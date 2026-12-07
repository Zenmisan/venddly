import type { FastifyInstance } from 'fastify';
import { prisma } from '@venddly/db';
import {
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
  type PublicOrderResponse,
} from '@venddly/shared';
import {
  CREDIT_PACKAGES,
  PaystackService,
  PLAN_MONTHLY_PRICE_KOBO,
  resolveCreditTopupQuote,
  verifyPaystackWebhookSignature,
} from '@venddly/payments';
import { publishStoreEvent } from '@venddly/workers/redis';
import { requireStoreRole } from '../middleware/auth';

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

    const resolved = await PaystackService.resolveBankAccount(parsed.data.accountNumber, parsed.data.bankCode);
    return resolved;
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/money/overview', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const { storeId } = request.params;
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [store, sub, weekOrders, creditAgg, nextExpiring] = await Promise.all([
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

    const creditsRemaining = creditAgg._sum.remainingCredits ?? 0;
    const alloc = resolveUsageAllocation({
      tier: sub?.tier ?? 'FREE',
      monthlyAllowanceUsed: sub?.monthlyAllowanceUsed ?? 0,
      borrowedHeadroomUsed: sub?.borrowedHeadroomUsed ?? 0,
      availableCredits: creditsRemaining,
    });

    const stageCfg = RISK_STAGE_CONFIGS[store.riskStage];

    return {
      sales: {
        weekGrossKobo: weekOrders._sum.totalKobo ?? 0,
        nextSettlementLabel: stageCfg.payoutSchedule === 'weekly' ? 'Weekly (Stage 1)' : 'Next business day',
        riskStage: store.riskStage,
        stageLimits: stageCfg,
        cleanOrdersCount: store.cleanOrdersCount,
        outstandingDebtKobo: store.outstandingDebtKobo,
        payoutVerified: store.payoutVerified,
        dvaEnabled: store.dvaEnabled,
        dvaAccountNumber: store.dvaAccountNumber,
        dvaBankName: store.dvaBankName,
      },
      billing: {
        tier: sub?.tier ?? 'FREE',
        status: sub?.status ?? 'ACTIVE',
        usagePercent: alloc.usagePercent,
        creditsRemaining,
        inHeadroom: alloc.inHeadroom,
        autoRenew: sub?.autoRenew ?? true,
        currentPeriodEnd: sub?.currentPeriodEnd ?? null,
        nextExpiryDate: nextExpiring?.expiresAt ?? null,
      },
    };
  });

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
    return { cancelAtPeriodEnd: true, currentPeriodEnd: sub.currentPeriodEnd };
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/settlements', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const items = await prisma.settlementRecord.findMany({ where: { storeId: request.params.storeId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return { items, nextCursor: null };
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/billing/credits/ledger', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const items = await prisma.creditLedgerEntry.findMany({ where: { storeId: request.params.storeId }, orderBy: { createdAt: 'desc' }, take: 50 });
    return { items, nextCursor: null };
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/billing/invoices', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const items = await prisma.venddlyInvoice.findMany({ where: { storeId: request.params.storeId }, orderBy: { issuedAt: 'desc' }, take: 50 });
    return { items, nextCursor: null };
  });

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
    return reply.status(201).send({ inviteId: `inv_${Date.now().toString(36)}` });
  });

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
