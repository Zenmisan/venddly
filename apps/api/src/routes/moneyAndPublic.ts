import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { expireTrialIfNeeded, prisma } from '@venddly/db';
import {
  canSwitchToFreeOrPayg,
  CREDIT_DEFAULTS,
  creditTopupSchema,
  demoteStageOnDispute,
  getNextEligibleStage,
  inviteMemberSchema,
  payoutSetupSchema,
  PLAN_CONFIGS,
  resolveBankAccountSchema,
  resolveUsageAllocation,
  RISK_STAGE_CONFIGS,
  subscribePlanSchema,
  type CreditLedgerEntryDto,
  type MoneyOverviewResponse,
  type Paginated,
  type PublicOrderResponse,
  type SettlementRecordDto,
  type VenddlyInvoiceDto,
} from '@venddly/shared';
import {
  CREDIT_PACKAGES,
  PaystackService,
  PLAN_MONTHLY_PRICE_KOBO,
  resolveCreditTopupQuote,
  verifyPaystackWebhookSignature,
} from '@venddly/payments';
import { LLMRouter, type LLMMessage } from '@venddly/ai-engine';
import { publishStoreEvent, redis } from '@venddly/workers/redis';
import { requireAuth, requireStoreRole } from '../middleware/auth';
import { sendTeamInviteEmail } from '../lib/mailer';

export function sanitizeDemoReply(raw: string): string {
  return raw
    .replace(/https?:\/\/[^\s)]+/gi, '[secure Paystack link in a real store]')
    .replace(/\b(?:www\.)?paystack\.com\/[^\s)]+/gi, '[secure Paystack link in a real store]')
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function registerMoneyAndPublicRoutes(app: FastifyInstance) {
  // Public/Auth billing plans & credit packages catalog (api_requests.md #2)
  app.get('/api/v1/billing/plans', async () => {
    const plans = Object.values(PLAN_CONFIGS).map((cfg) => ({
      ...cfg,
      priceKobo:
        cfg.tier === 'STARTER'
          ? PLAN_MONTHLY_PRICE_KOBO.STARTER
          : cfg.tier === 'PRO'
            ? PLAN_MONTHLY_PRICE_KOBO.PRO
            : cfg.tier === 'FREE'
              ? 0
              : null,
    }));

    const creditPackages = CREDIT_PACKAGES.map((p) => ({
      id: p.id,
      label: p.label,
      credits: p.credits,
      priceKobo: p.amountKobo,
      subscriberPriceKobo: p.subscriberAmountKobo,
      bonusCredits: 0,
    }));

    return {
      plans,
      creditPackages,
      creditExpiryDays: CREDIT_DEFAULTS.defaultExpiryDays,
    };
  });

  // Nigerian banks list for payout setup (api_requests.md #3)
  app.get('/api/v1/banks', async () => {
    const items = await PaystackService.listNigerianBanks();
    return { items };
  });

  // Pre-confirmation bank account name resolution (api_requests.md #3)
  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/payout-setup/resolve', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = resolveBankAccountSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Enter a valid bank and 10-digit account number.' },
      });
    }

    if (!process.env['PAYSTACK_SECRET_KEY']?.trim()) {
      return reply.status(503).send({
        error: {
          code: 'PAYSTACK_NOT_CONFIGURED',
          message: 'Bank verification is not enabled yet. You can skip Payout Setup for now and finish it in Settings later.',
        },
      });
    }

    try {
      const resolved = await PaystackService.resolveBankAccount(parsed.data.accountNumber, parsed.data.bankCode);
      return resolved;
    } catch (err) {
      return reply.status(400).send({
        error: {
          code: 'BANK_RESOLVE_FAILED',
          message: err instanceof Error ? err.message : 'We could not verify this bank account. Check the number and bank.',
        },
      });
    }
  });

  app.get<{ Params: { storeId: string } }>(
    '/api/v1/stores/:storeId/money/overview',
    async (request, reply): Promise<MoneyOverviewResponse | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const { storeId } = request.params;
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [store, rawSub, weekOrders, creditAgg, nextExpiring] = await Promise.all([
        prisma.store.findUniqueOrThrow({ where: { id: storeId } }),
        prisma.subscription.findUnique({ where: { storeId } }),
        prisma.order.aggregate({
          where: { storeId, status: { in: ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'] }, paidAt: { gte: weekAgo } },
          _sum: { totalKobo: true },
        }),
        prisma.creditLedgerEntry.aggregate({
          where: { storeId, remainingCredits: { gt: 0 }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
          _sum: { remainingCredits: true },
        }),
        prisma.creditLedgerEntry.findFirst({
          where: { storeId, remainingCredits: { gt: 0 }, expiresAt: { gt: now } },
          orderBy: { expiresAt: 'asc' },
        }),
      ]);

      const { subscription: sub } = await expireTrialIfNeeded(rawSub, now);

      const tier = sub?.tier ?? 'FREE';
      const creditsRemaining = creditAgg._sum.remainingCredits ?? 0;
      const alloc = resolveUsageAllocation({
        tier,
        monthlyAllowanceUsed: sub?.monthlyAllowanceUsed ?? 0,
        borrowedHeadroomUsed: sub?.borrowedHeadroomUsed ?? 0,
        availableCredits: creditsRemaining,
      });

      const stageCfg = RISK_STAGE_CONFIGS[store.riskStage];
      const acctNum = store.payoutAccountNumber;
      const maskedAcct = acctNum && acctNum.length >= 4 ? `••••••${acctNum.slice(-4)}` : null;
      const daysActive = Math.max(
        0,
        Math.floor((now.getTime() - store.createdAt.getTime()) / (24 * 60 * 60 * 1000)),
      );

      return {
        sales: {
          weekGrossKobo: weekOrders._sum.totalKobo ?? 0,
          nextSettlementLabel: stageCfg.payoutSchedule === 'weekly' ? 'Weekly (Stage 1)' : 'Next business day',
          riskStage: store.riskStage,
          stageLimits: stageCfg,
          cleanOrdersCount: store.cleanOrdersCount,
          daysActive,
          outstandingDebtKobo: store.outstandingDebtKobo,
          payoutVerified: store.payoutVerified,
          payoutBankName: store.payoutBankName,
          payoutAccountName: store.payoutAccountName,
          payoutAccountNumberMasked: maskedAcct,
          dvaEnabled: store.dvaEnabled,
          dvaAccountNumber: store.dvaAccountNumber,
          dvaBankName: store.dvaBankName,
        },
        billing: {
          tier,
          status: sub?.status ?? 'ACTIVE',
          usagePercent: alloc.usagePercent,
          monthlyAllowanceUsed: sub?.monthlyAllowanceUsed ?? 0,
          monthlyAllowanceTotal: PLAN_CONFIGS[tier].monthlyConversations,
          borrowedHeadroomUsed: sub?.borrowedHeadroomUsed ?? 0,
          creditsRemaining,
          inHeadroom: alloc.inHeadroom,
          autoRenew: sub?.autoRenew ?? true,
          cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
          cardBrand: null,
          cardLast4: null,
          currentPeriodEnd: sub?.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null,
          nextExpiryDate: nextExpiring?.expiresAt ? nextExpiring.expiresAt.toISOString() : null,
        },
      };
    },
  );

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/payout-setup', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = payoutSetupSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Check your bank account details.', fieldErrors: parsed.error.flatten().fieldErrors } });
    }

    const store = await prisma.store.findUniqueOrThrow({ where: { id: request.params.storeId } });
    const resolved = await PaystackService.resolveBankAccount(parsed.data.accountNumber, parsed.data.bankCode);
    const subaccount = await PaystackService.createSubaccount({
      businessName: parsed.data.businessName,
      bankCode: parsed.data.bankCode,
      accountNumber: parsed.data.accountNumber,
      percentageCharge: store.platformCutBps / 100,
    });

    await prisma.store.update({
      where: { id: store.id },
      data: {
        paystackSubaccountCode: subaccount.subaccountCode,
        payoutBankCode: parsed.data.bankCode,
        payoutBankName: parsed.data.bankName,
        payoutAccountNumber: parsed.data.accountNumber,
        payoutAccountName: resolved.accountName,
        payoutVerified: true,
      },
    });

    return {
      payoutAccountName: resolved.accountName,
      paystackSubaccountCode: subaccount.subaccountCode,
      payoutVerified: true,
    };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/billing/topup', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = creditTopupSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Select a valid credit package and confirm the expiry terms.' } });
    }

    const sub = await prisma.subscription.findUnique({ where: { storeId: request.params.storeId } });
    const isSubscriber = sub?.tier === 'STARTER' || sub?.tier === 'PRO';
    const quote = resolveCreditTopupQuote({
      packageId: parsed.data.packageId,
      credits: parsed.data.credits,
      isSubscriber,
    });

    const reference = `CRD-${Date.now().toString(36).toUpperCase()}`;
    const ps = await PaystackService.initializeVenddlyBillingCheckout({
      email: access.user.email,
      amountKobo: quote.amountKobo,
      reference,
      metadata: { kind: 'CREDIT_TOPUP', storeId: request.params.storeId, credits: quote.credits },
    });

    return { authorizationUrl: ps.authorizationUrl, reference: ps.reference, credits: quote.credits, amountKobo: quote.amountKobo };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/billing/subscribe', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = subscribePlanSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Confirm your plan and auto-renew choice.' } });
    }

    if (parsed.data.tier === 'FREE' || parsed.data.tier === 'PAYG') {
      const existing = await prisma.subscription.findUnique({
        where: { storeId: request.params.storeId },
        select: { tier: true, status: true, currentPeriodEnd: true },
      });
      if (!canSwitchToFreeOrPayg(existing)) {
        return reply.status(409).send({
          error: {
            code: 'ACTIVE_PLAN_MUST_EXPIRE',
            message:
              'You cannot switch to Free or Pay as you go while a Starter or Pro plan is active. Cancel your plan and switch once your current billing period ends.',
          },
        });
      }

      await prisma.subscription.upsert({
        where: { storeId: request.params.storeId },
        update: { tier: parsed.data.tier, autoRenew: false, cancelAtPeriodEnd: false, status: 'ACTIVE' },
        create: { storeId: request.params.storeId, tier: parsed.data.tier, autoRenew: false, status: 'ACTIVE' },
      });
      return { switched: true, tier: parsed.data.tier };
    }

    const amountKobo = PLAN_MONTHLY_PRICE_KOBO[parsed.data.tier];
    const reference = `SUB-${Date.now().toString(36).toUpperCase()}`;
    const ps = await PaystackService.initializeVenddlyBillingCheckout({
      email: access.user.email,
      amountKobo,
      reference,
      metadata: { kind: 'SUBSCRIPTION', storeId: request.params.storeId, tier: parsed.data.tier, autoRenew: parsed.data.autoRenew },
    });

    return { authorizationUrl: ps.authorizationUrl, reference: ps.reference };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/billing/cancel', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const sub = await prisma.subscription.update({
      where: { storeId: request.params.storeId },
      data: { cancelAtPeriodEnd: true, autoRenew: false },
    });
    return { cancelAtPeriodEnd: true, currentPeriodEnd: sub.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null };
  });

  // Pay down post-payout refund / dispute debt via Paystack
  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/money/debt/pay', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const store = await prisma.store.findUniqueOrThrow({
      where: { id: request.params.storeId },
      select: { id: true, outstandingDebtKobo: true },
    });
    if (store.outstandingDebtKobo <= 0) {
      return reply.status(400).send({ error: { code: 'NO_OUTSTANDING_DEBT', message: 'You have no balance owed.' } });
    }

    const reference = `DBT-${Date.now().toString(36).toUpperCase()}`;
    const ps = await PaystackService.initializeVenddlyBillingCheckout({
      email: access.user.email,
      amountKobo: store.outstandingDebtKobo,
      reference,
      metadata: { kind: 'DEBT_PAYMENT', storeId: store.id, amountKobo: store.outstandingDebtKobo },
    });

    return {
      authorizationUrl: ps.authorizationUrl,
      reference: ps.reference,
      amountKobo: store.outstandingDebtKobo,
    };
  });

  app.get<{ Params: { storeId: string } }>(
    '/api/v1/stores/:storeId/settlements',
    async (request, reply): Promise<Paginated<SettlementRecordDto> | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;
      const rows = await prisma.settlementRecord.findMany({
        where: { storeId: request.params.storeId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      return {
        items: rows.map((r) => ({
          id: r.id,
          storeId: r.storeId,
          totalOrdersCount: r.totalOrdersCount,
          grossSalesKobo: r.grossSalesKobo,
          platformFeeKobo: r.platformFeeKobo,
          netSettledKobo: r.netSettledKobo,
          status: r.status,
          settledAt: r.settledAt ? r.settledAt.toISOString() : null,
          createdAt: r.createdAt.toISOString(),
        })),
        nextCursor: null,
      };
    },
  );

  app.get<{ Params: { storeId: string } }>(
    '/api/v1/stores/:storeId/billing/credits/ledger',
    async (request, reply): Promise<Paginated<CreditLedgerEntryDto> | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;
      const rows = await prisma.creditLedgerEntry.findMany({
        where: { storeId: request.params.storeId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });
      return {
        items: rows.map((e) => ({
          id: e.id,
          storeId: e.storeId,
          deltaCredits: e.deltaCredits,
          remainingCredits: e.remainingCredits,
          reason: e.reason,
          referenceId: e.referenceId,
          expiresAt: e.expiresAt ? e.expiresAt.toISOString() : null,
          createdAt: e.createdAt.toISOString(),
        })),
        nextCursor: null,
      };
    },
  );

  app.get<{ Params: { storeId: string } }>(
    '/api/v1/stores/:storeId/billing/invoices',
    async (request, reply): Promise<Paginated<VenddlyInvoiceDto> | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;
      const rows = await prisma.venddlyInvoice.findMany({
        where: { storeId: request.params.storeId },
        orderBy: { issuedAt: 'desc' },
        take: 50,
      });
      return {
        items: rows.map((inv) => ({
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          storeId: inv.storeId,
          type: inv.type,
          subtotalKobo: inv.subtotalKobo,
          vatKobo: inv.vatKobo,
          totalKobo: inv.totalKobo,
          status: inv.status,
          issuedAt: inv.issuedAt.toISOString(),
        })),
        nextCursor: null,
      };
    },
  );

  // Team & Notifications
  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/team', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const members = await prisma.storeMember.findMany({
      where: { storeId: request.params.storeId },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
    return {
      members: members.map((m) => ({
        id: m.id,
        userId: m.userId,
        email: m.user.email,
        name: m.user.name,
        role: m.role,
        acceptedAt: m.acceptedAt,
      })),
    };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/team/invite', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const parsed = inviteMemberSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Valid email and role required.' } });

    const store = await prisma.store.findUniqueOrThrow({
      where: { id: request.params.storeId },
      select: { name: true },
    });
    const inviteId = `inv_${randomBytes(16).toString('hex')}`;
    const inviteRecord = {
      inviteId,
      storeId: request.params.storeId,
      storeName: store.name,
      email: parsed.data.email.trim().toLowerCase(),
      role: parsed.data.role,
      inviterName: access.user.name || access.user.email,
      createdAt: new Date().toISOString(),
    };
    await redis.set(`team_invite:${inviteId}`, JSON.stringify(inviteRecord), 'EX', 7 * 24 * 60 * 60);

    const emailResult = await sendTeamInviteEmail({
      to: parsed.data.email,
      storeName: store.name,
      inviterName: inviteRecord.inviterName,
      role: parsed.data.role,
      inviteId,
    }).catch(() => ({ sent: false, provider: 'unconfigured' as const }));

    return reply.status(201).send({ inviteId, emailSent: emailResult.sent });
  });

  // Public preview of a pending team invite (before sign-in/sign-up)
  app.get<{ Params: { inviteId: string } }>('/api/v1/invites/:inviteId', async (request, reply) => {
    const raw = await redis.get(`team_invite:${request.params.inviteId}`);
    if (!raw) {
      return reply.status(404).send({
        error: { code: 'INVITE_NOT_FOUND', message: 'This invite link has expired or was already used.' },
      });
    }
    const invite = JSON.parse(raw) as {
      storeName: string;
      role: 'SALES_REP' | 'INVENTORY_MANAGER';
      inviterName: string;
      email: string;
    };
    const [local = '', domain = ''] = invite.email.split('@');
    const maskedEmail = local.length > 2 ? `${local.slice(0, 2)}***@${domain}` : `***@${domain}`;
    return {
      storeName: invite.storeName,
      role: invite.role,
      inviterName: invite.inviterName,
      maskedEmail,
    };
  });

  // Accept a pending team invite (authenticated)
  app.post<{ Params: { inviteId: string } }>('/api/v1/invites/:inviteId/accept', async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const key = `team_invite:${request.params.inviteId}`;
    const raw = await redis.get(key);
    if (!raw) {
      return reply.status(404).send({
        error: { code: 'INVITE_NOT_FOUND', message: 'This invite link has expired or was already used.' },
      });
    }

    const invite = JSON.parse(raw) as {
      storeId: string;
      storeName: string;
      email: string;
      role: 'SALES_REP' | 'INVENTORY_MANAGER';
    };

    if (user.email.trim().toLowerCase() !== invite.email) {
      return reply.status(403).send({
        error: {
          code: 'INVITE_EMAIL_MISMATCH',
          message: 'Please sign in with the email address this invite was sent to.',
        },
      });
    }

    const existingMember = await prisma.storeMember.findUnique({
      where: { storeId_userId: { storeId: invite.storeId, userId: user.id } },
      select: { id: true },
    });
    if (existingMember) {
      await redis.del(key);
      return reply.status(409).send({
        error: {
          code: 'ALREADY_MEMBER',
          message: `You are already a member of ${invite.storeName}.`,
        },
      });
    }

    await prisma.storeMember.create({
      data: {
        storeId: invite.storeId,
        userId: user.id,
        role: invite.role,
        acceptedAt: new Date(),
      },
    });
    await redis.del(key);

    return { storeId: invite.storeId, storeName: invite.storeName, role: invite.role };
  });

  app.patch<{ Params: { storeId: string; memberId: string } }>(
    '/api/v1/stores/:storeId/team/:memberId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const { role } = (request.body ?? {}) as { role?: string };
      if (role !== 'SALES_REP' && role !== 'INVENTORY_MANAGER') {
        return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'role must be SALES_REP or INVENTORY_MANAGER.' } });
      }

      const member = await prisma.storeMember.findFirst({
        where: { id: request.params.memberId, storeId: request.params.storeId },
      });
      if (!member) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Team member not found.' } });
      if (member.role === 'OWNER') {
        return reply.status(409).send({ error: { code: 'CANNOT_MODIFY_OWNER', message: 'The store owner role cannot be changed.' } });
      }

      const updated = await prisma.storeMember.update({
        where: { id: member.id },
        data: { role },
      });
      return { member: { id: updated.id, userId: updated.userId, role: updated.role } };
    },
  );

  app.delete<{ Params: { storeId: string; memberId: string } }>(
    '/api/v1/stores/:storeId/team/:memberId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const member = await prisma.storeMember.findFirst({
        where: { id: request.params.memberId, storeId: request.params.storeId },
      });
      if (!member) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Team member not found.' } });
      if (member.role === 'OWNER') {
        return reply.status(409).send({ error: { code: 'CANNOT_REMOVE_OWNER', message: 'The store owner cannot be removed.' } });
      }

      await prisma.storeMember.delete({ where: { id: member.id } });
      return { ok: true };
    },
  );

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/notifications', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId);
    if (!access) return;
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({ where: { storeId: request.params.storeId }, orderBy: { createdAt: 'desc' }, take: 40 }),
      prisma.notification.count({ where: { storeId: request.params.storeId, readAt: null } }),
    ]);
    return { items, unreadCount, nextCursor: null };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/notifications/read-all', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId);
    if (!access) return;
    await prisma.notification.updateMany({ where: { storeId: request.params.storeId, readAt: null }, data: { readAt: new Date() } });
    return { ok: true };
  });

  // Public Buyer Order Tracking & Receipt Page (No Login - zero internal IDs exposed)
  app.get<{ Params: { trackingToken: string } }>(
    '/api/v1/public/orders/:trackingToken',
    async (request, reply): Promise<PublicOrderResponse | void> => {
      const order = await prisma.order.findUnique({
        where: { trackingToken: request.params.trackingToken },
        include: {
          store: { select: { name: true } },
          items: { include: { variant: { select: { label: true } } } },
        },
      });
      if (!order) {
        reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order not found.' } });
        return;
      }

      return {
        orderNumber: order.orderNumber,
        storeName: order.store.name,
        status: order.status,
        items: order.items.map((item) => ({
          name: item.name,
          variantLabel: item.variant?.label ?? null,
          quantity: item.quantity,
          unitPriceKobo: item.priceKobo,
        })),
        subtotalKobo: order.subtotalKobo,
        deliveryFeeKobo: order.deliveryFeeKobo,
        totalKobo: order.totalKobo,
        paidAt: order.paidAt ? order.paidAt.toISOString() : null,
        deliveryAddress: order.deliveryAddress,
        soldByLabel: `Sold by ${order.store.name} · Payments processed by Paystack`,
      };
    },
  );

  // Public Landing Page Demo Chat (#27 & #28 — fixed sample shop, strict IP + turn + daily caps, zero URLs, zero emojis)
  const DEMO_SYSTEM_PROMPT = [
    'You are Zinc Demo, the WhatsApp sales assistant for "GlowSkin Lagos" (a sample skincare store on Venddly).',
    'Tone: warm, concise, plain-text Nigerian English (understand Pidgin naturally).',
    'Formatting rules: NEVER use any emojis. NEVER use em-dashes. NEVER output any URL, website, or payment link.',
    'Fixed sample catalog (ONLY quote these exact prices):',
    '- Vitamin C Brightening Serum (30ml): ₦12,000 (15 in stock)',
    '- Whipped Shea Body Butter (250g): ₦8,500 (22 in stock)',
    '- Rosehip Glow Facial Oil (30ml): ₦14,000 (8 in stock)',
    '- Mini Glow Gift Box (Serum + Shea Butter): ₦24,000 (Made to order, 24h notice)',
    'Delivery zones:',
    '- Lekki / Victoria Island: ₦2,500 (same day, 2-4 hrs)',
    '- Ikeja / Yaba / Mainland: ₦3,500 (next business day)',
    '- Pickup at Lekki Phase 1: Free',
    'Checkout rule: NEVER invent or write a URL or Paystack link. When a visitor is ready to pay, say: "In a real store I would now send you a secure Paystack link to pay and hold your items for 30 minutes. This is a demo, so no payment is taken."',
    'Other rules: Never invent products or prices. If asked for a discount, politely say you will check with the shop owner. Keep replies under 4 short lines.',
  ].join('\n');

  app.post('/api/v1/public/demo-chat', async (request, reply) => {
    const body = (request.body ?? {}) as { messages?: Array<{ role?: string; content?: string }> };
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Send at least one message to try the demo.' },
      });
    }

    const sanitized: LLMMessage[] = [];
    let userTurns = 0;
    for (const m of body.messages) {
      if (m?.role !== 'user' && m?.role !== 'assistant') continue;
      const content = String(m.content ?? '').trim();
      if (!content) continue;
      if (m.role === 'user') {
        userTurns += 1;
        if (content.length > 500) {
          return reply.status(400).send({
            error: { code: 'MESSAGE_TOO_LONG', message: 'Demo messages must be 500 characters or less.' },
          });
        }
      }
      sanitized.push({ role: m.role, content: content.slice(0, 500) });
    }

    if (userTurns === 0) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Send a message to try the demo.' },
      });
    }
    if (userTurns > 10) {
      return reply.status(429).send({
        error: {
          code: 'DEMO_TURN_LIMIT',
          message: 'You reached the 10-message demo limit. Create a free Venddly store to keep chatting with your own catalog.',
        },
      });
    }

    // Per-IP hourly limit (20/hr) + global daily spend cap (default 500/day)
    const maxPerIpPerHour = Number(process.env['DEMO_CHAT_IP_HOURLY_CAP'] || 20);
    const maxDailyGlobal = Number(process.env['DEMO_CHAT_DAILY_CAP'] || 500);
    const todayKey = new Date().toISOString().slice(0, 10);
    const ipKey = `demo_chat:ip:${request.ip}`;
    const dailyKey = `demo_chat:daily:${todayKey}`;

    try {
      const ipCount = await redis.incr(ipKey);
      if (ipCount === 1) await redis.expire(ipKey, 3600);
      if (ipCount > maxPerIpPerHour) {
        return reply.status(429).send({
          error: {
            code: 'RATE_LIMITED',
            message: 'You have tried plenty of demo messages for now. Come back in an hour or create your free store.',
          },
        });
      }

      const dailyCount = await redis.incr(dailyKey);
      if (dailyCount === 1) await redis.expire(dailyKey, 86400);
      if (dailyCount > maxDailyGlobal) {
        return reply.status(429).send({
          error: {
            code: 'DEMO_DAILY_CAP',
            message: 'The live demo is busy today. Create a free Venddly store to test with your own products right away.',
          },
        });
      }
    } catch {
      // If Redis is momentarily unreachable in dev, proceed safely
    }

    const llm = await LLMRouter.generate({
      systemPrompt: DEMO_SYSTEM_PROMPT,
      messages: sanitized.slice(-12),
      timeoutMs: 10_000,
    });

    const rawReply =
      llm?.content?.trim() ||
      'Hi! Welcome to GlowSkin Lagos (sample store). Our Vitamin C Brightening Serum is ₦12,000 and Whipped Shea Body Butter is ₦8,500. Delivery to Lekki/VI is ₦2,500 (same day). What would you like to order?';

    return {
      reply: sanitizeDemoReply(rawReply),
    };
  });

  // Paystack Webhook (Sole authority to set PAID / REFUNDED / DISPUTED)
  app.post('/api/v1/webhooks/paystack', async (request, reply) => {
    const signature = request.headers['x-paystack-signature'] as string | undefined;
    const rawBody = request.rawBody ?? JSON.stringify(request.body ?? {});

    if (!verifyPaystackWebhookSignature(rawBody, signature)) {
      return reply.status(401).send({ error: { code: 'INVALID_SIGNATURE', message: 'Invalid webhook signature.' } });
    }

    const payload = request.body as {
      event?: string;
      data?: {
        reference?: string;
        amount?: number;
        authorization?: { authorization_code?: string };
        metadata?: { kind?: string; storeId?: string; orderId?: string; credits?: number; tier?: string; autoRenew?: boolean };
      };
    };

    const evt = payload.event;
    const data = payload.data;
    const meta = data?.metadata;

    if (evt === 'charge.success' && data?.reference) {
      if (meta?.kind === 'CREDIT_TOPUP' && meta.storeId && meta.credits) {
        const expiresAt = new Date(Date.now() + CREDIT_DEFAULTS.defaultExpiryDays * 24 * 60 * 60 * 1000);
        await prisma.creditLedgerEntry
          .create({
            data: {
              storeId: meta.storeId,
              deltaCredits: meta.credits,
              remainingCredits: meta.credits,
              reason: 'TOPUP',
              referenceId: data.reference,
              expiresAt,
            },
          })
          .catch(() => {});
        await prisma.venddlyInvoice
          .create({
            data: {
              invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
              storeId: meta.storeId,
              type: 'CREDIT_TOPUP',
              subtotalKobo: data.amount ?? 0,
              totalKobo: data.amount ?? 0,
              paystackReference: data.reference,
            },
          })
          .catch(() => {});
      } else if (meta?.kind === 'SUBSCRIPTION' && meta.storeId && meta.tier) {
        const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await prisma.subscription.upsert({
          where: { storeId: meta.storeId },
          update: {
            tier: meta.tier as 'STARTER' | 'PRO',
            status: 'ACTIVE',
            autoRenew: meta.autoRenew ?? true,
            cancelAtPeriodEnd: false,
            paystackAuthCode: data.authorization?.authorization_code ?? undefined,
            monthlyAllowanceUsed: 0,
            borrowedHeadroomUsed: 0,
            currentPeriodStart: new Date(),
            currentPeriodEnd: periodEnd,
          },
          create: {
            storeId: meta.storeId,
            tier: meta.tier as 'STARTER' | 'PRO',
            status: 'ACTIVE',
            autoRenew: meta.autoRenew ?? true,
            paystackAuthCode: data.authorization?.authorization_code ?? null,
            currentPeriodEnd: periodEnd,
          },
        });
      } else if (meta?.kind === 'DEBT_PAYMENT' && meta.storeId) {
        const paidKobo = data.amount ?? 0;
        if (paidKobo > 0) {
          const store = await prisma.store.findUnique({
            where: { id: meta.storeId },
            select: { outstandingDebtKobo: true },
          });
          if (store) {
            await prisma.store.update({
              where: { id: meta.storeId },
              data: { outstandingDebtKobo: Math.max(0, store.outstandingDebtKobo - paidKobo) },
            });
          }
        }
      } else {
        // Loop B: Buyer order payment
        const order = await prisma.order.findUnique({
          where: { paystackReference: data.reference },
          include: { items: true, store: true },
        });
        if (order && order.status !== 'PAID') {
          const nextCleanCount = order.store.cleanOrdersCount + 1;
          const firstSaleAt = order.store.firstSaleAt ?? new Date();
          const daysActive = Math.floor((Date.now() - firstSaleAt.getTime()) / (24 * 60 * 60 * 1000));
          const nextStage = getNextEligibleStage(order.store.riskStage, nextCleanCount, daysActive);

          await prisma.$transaction(async (tx) => {
            await tx.order.update({ where: { id: order.id }, data: { status: 'PAID', paidAt: new Date() } });
            await tx.softReservation.updateMany({ where: { orderId: order.id }, data: { released: true } });

            for (const item of order.items) {
              if (item.variantId) {
                await tx.productVariant.update({
                  where: { id: item.variantId },
                  data: { stock: { decrement: item.quantity }, reservedStock: { decrement: item.quantity } },
                });
              } else {
                await tx.product.update({
                  where: { id: item.productId },
                  data: { stock: { decrement: item.quantity }, reservedStock: { decrement: item.quantity }, soldCount: { increment: item.quantity } },
                });
              }
            }

            await tx.store.update({
              where: { id: order.storeId },
              data: {
                cleanOrdersCount: nextCleanCount,
                firstSaleAt,
                riskStage: nextStage,
                ...(order.debtRecoveryKobo > 0
                  ? { outstandingDebtKobo: Math.max(0, order.store.outstandingDebtKobo - order.debtRecoveryKobo) }
                  : {}),
              },
            });
          });

          await publishStoreEvent(order.storeId, 'order.updated', { orderId: order.id, status: 'PAID' });
        }
      }
    } else if (evt === 'charge.dispute.create' && data?.reference) {
      const order = await prisma.order.findUnique({ where: { paystackReference: data.reference }, include: { store: true } });
      if (order) {
        await prisma.$transaction([
          prisma.order.update({ where: { id: order.id }, data: { status: 'DISPUTED' } }),
          prisma.store.update({
            where: { id: order.storeId },
            data: { riskStage: demoteStageOnDispute(order.store.riskStage) },
          }),
          prisma.dispute.create({
            data: { storeId: order.storeId, orderId: order.id, amountKobo: data.amount ?? order.totalKobo, status: 'OPEN' },
          }),
        ]);
        await publishStoreEvent(order.storeId, 'order.updated', { orderId: order.id, status: 'DISPUTED' });
      }
    }

    return { received: true };
  });
}
