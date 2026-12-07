import type { FastifyInstance } from 'fastify';
import { prisma } from '@venddly/db';
import {
  aiGuardrailsSchema,
  businessHoursSchema,
  CREDIT_DEFAULTS,
  greetingAndChatModeSchema,
  ignoreContactsBulkSchema,
  isWhatsAppLid,
  normalizePhoneNumber,
  normalizeWhatsAppLid,
  notificationPreferencesSchema,
  onboardingStepToIndex,
  resolveUsageAllocation,
  storeProfileSchema,
  updateOnboardingStepSchema,
  type AiOffReason,
  type HomeResponse,
  type NeedsYouItem,
  type RecentChat,
  type SetupChecklistItem,
  type StatusStripResponse,
  type WhatsAppStatusResponse,
} from '@venddly/shared';
import { VenddlySalesAgent } from '@venddly/ai-engine';
import { redis } from '@venddly/workers/redis';
import { requireAuth, requireStoreRole } from '../middleware/auth';
import { sendMerchantTestEmail } from '../lib/mailer';

export async function registerStoreRoutes(app: FastifyInstance) {
  app.post('/api/v1/stores', async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const parsed = storeProfileSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Check your store details.', fieldErrors: parsed.error.flatten().fieldErrors },
      });
    }

    const baseSlug =
      parsed.data.slug ||
      parsed.data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);
    const slug = `${baseSlug || 'store'}-${Date.now().toString(36).slice(-4)}`;

    const trialEndsAt = new Date(Date.now() + CREDIT_DEFAULTS.trialDays * 24 * 60 * 60 * 1000);

    const store = await prisma.store.create({
      data: {
        name: parsed.data.name,
        slug,
        category: parsed.data.category ?? null,
        description: parsed.data.description ?? null,
        aiName: parsed.data.aiName ?? null,
        aiTone: parsed.data.aiTone,
        timezone: parsed.data.timezone,
        portfolioUrls: parsed.data.portfolioUrls,
        members: { create: { userId: user.id, role: 'OWNER', acceptedAt: new Date() } },
        whatsappConnections: { create: { transport: 'BAILEYS_V7', status: 'DISCONNECTED' } },
        subscription: { create: { tier: 'PRO', status: 'TRIALING', trialEndsAt, currentPeriodEnd: trialEndsAt } },
      },
    });

    return reply.status(201).send({ store });
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/status-strip', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId);
    if (!access) return;

    const { storeId } = request.params;
    const now = new Date();
    const [store, wa, sub, credits, handoffs] = await Promise.all([
      prisma.store.findUniqueOrThrow({ where: { id: storeId } }),
      prisma.whatsAppConnection.findFirst({ where: { storeId } }),
      prisma.subscription.findUnique({ where: { storeId } }),
      prisma.creditLedgerEntry.aggregate({
        where: { storeId, remainingCredits: { gt: 0 }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        _sum: { remainingCredits: true },
      }),
      prisma.conversation.count({ where: { storeId, state: 'HANDOFF' } }),
    ]);

    const creditsRemaining = credits._sum.remainingCredits ?? 0;
    const alloc = resolveUsageAllocation({
      tier: sub?.tier ?? 'FREE',
      monthlyAllowanceUsed: sub?.monthlyAllowanceUsed ?? 0,
      borrowedHeadroomUsed: sub?.borrowedHeadroomUsed ?? 0,
      availableCredits: creditsRemaining,
    });

    let aiOffReason: AiOffReason | null = null;
    if (!store.isLive) {
      aiOffReason = 'NOT_LIVE';
    } else if (store.aiPausedManually) {
      aiOffReason = 'MERCHANT_PAUSED';
    } else if (!alloc.allowAiReply) {
      aiOffReason = 'CREDITS';
    }

    return {
      whatsappStatus: wa?.status ?? 'DISCONNECTED',
      aiLive: aiOffReason === null,
      aiOffReason,
      planTier: sub?.tier ?? 'FREE',
      usagePercent: alloc.usagePercent,
      creditsRemaining,
      inHeadroom: alloc.inHeadroom,
      pendingHandoffs: handoffs,
      payoutVerified: store.payoutVerified,
    };
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/home', async (request, reply): Promise<HomeResponse | void> => {
    const access = await requireStoreRole(request, reply, request.params.storeId);
    if (!access) return;

    const { storeId } = request.params;
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [
      todayOrders,
      handoffConvs,
      pendingApprovalOrders,
      openDisputes,
      lowStockProducts,
      recentConvs,
      latestBriefing,
      store,
      wa,
      productCount,
      ignoredCount,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: { storeId, status: { in: ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'] }, paidAt: { gte: startOfDay } },
        _sum: { totalKobo: true },
        _count: { id: true },
      }),
      prisma.conversation.findMany({
        where: { storeId, state: 'HANDOFF' },
        include: {
          customer: { select: { name: true, phoneNumber: true } },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
        orderBy: { lastMessageAt: 'desc' },
        take: 5,
      }),
      prisma.order.findMany({
        where: { storeId, status: 'PENDING_APPROVAL' },
        include: { customer: { select: { name: true, phoneNumber: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.dispute.findMany({
        where: { storeId, status: 'OPEN' },
        include: { order: { select: { orderNumber: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.product.findMany({
        where: { storeId, isActive: true, isMadeToOrder: false, stock: { lte: 3 } },
        orderBy: { stock: 'asc' },
        take: 5,
      }),
      prisma.conversation.findMany({
        where: { storeId, state: { not: 'PERSONAL' } },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              phoneNumber: true,
              orders: { orderBy: { createdAt: 'desc' }, take: 1, select: { totalKobo: true } },
            },
          },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
        orderBy: { lastMessageAt: 'desc' },
        take: 6,
      }),
      prisma.advisorBriefing.findFirst({ where: { storeId }, orderBy: { date: 'desc' } }),
      prisma.store.findUniqueOrThrow({ where: { id: storeId } }),
      prisma.whatsAppConnection.findFirst({ where: { storeId } }),
      prisma.product.count({ where: { storeId, isActive: true } }),
      prisma.ignoredContact.count({ where: { storeId } }),
    ]);

    const needsYou: NeedsYouItem[] = [
      ...handoffConvs.map((c) => ({
        type: 'HANDOFF' as const,
        title: c.customer.name || c.customer.phoneNumber || 'Customer',
        detail: c.messages[0]?.content.slice(0, 100) || 'Requested human help',
        entityId: c.id,
        createdAt: c.lastMessageAt.toISOString(),
      })),
      ...pendingApprovalOrders.map((o) => ({
        type: 'ORDER_APPROVAL' as const,
        title: o.customer.name || o.orderNumber,
        detail: `Order ${o.orderNumber} exceeds store limit and needs approval`,
        entityId: o.id,
        createdAt: o.createdAt.toISOString(),
      })),
      ...openDisputes.map((d) => ({
        type: 'DISPUTE' as const,
        title: `Dispute on ${d.order.orderNumber}`,
        detail: d.reason || 'Submit delivery or chat evidence before deadline',
        entityId: d.orderId,
        createdAt: d.createdAt.toISOString(),
      })),
      ...lowStockProducts.map((p) => ({
        type: 'LOW_STOCK' as const,
        title: p.name,
        detail: p.stock === 0 ? 'Out of stock' : `Only ${p.stock} left in stock`,
        entityId: p.id,
        createdAt: p.updatedAt.toISOString(),
      })),
    ];

    const setupChecklist: SetupChecklistItem[] = [
      { id: 'whatsapp', label: 'Link WhatsApp', done: wa?.status === 'CONNECTED' },
      { id: 'products', label: 'Add your first products', done: productCount > 0 },
      { id: 'payout', label: 'Set up payout bank account', done: store.payoutVerified },
      { id: 'ignore-list', label: 'Protect personal chats', done: ignoredCount > 0 },
      { id: 'go-live', label: 'Go live', done: store.isLive },
    ];

    const recentChats: RecentChat[] = recentConvs.map((c) => ({
      conversationId: c.id,
      customerName: c.customer.name || c.customer.phoneNumber || 'Customer',
      lastMessagePreview: c.messages[0]?.content.slice(0, 100) || '',
      stateLabel: c.state === 'HANDOFF' ? 'Needs you' : c.state === 'PAUSED' ? 'Paused' : 'AI active',
      orderTotalKobo: c.customer.orders[0]?.totalKobo ?? null,
      updatedAt: c.lastMessageAt.toISOString(),
    }));

    return {
      todaySalesKobo: todayOrders._sum.totalKobo ?? 0,
      todayOrdersCount: todayOrders._count.id,
      needsYou,
      setupChecklist,
      recentChats,
      latestBriefing: latestBriefing
        ? { summary: latestBriefing.briefingText, createdAt: latestBriefing.generatedAt.toISOString() }
        : null,
    };
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/profile', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = storeProfileSchema.partial().safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid store profile.', fieldErrors: parsed.error.flatten().fieldErrors } });
    }

    const store = await prisma.store.update({
      where: { id: request.params.storeId },
      data: parsed.data,
    });
    return { store };
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/greeting', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = greetingAndChatModeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid greeting settings.', fieldErrors: parsed.error.flatten().fieldErrors } });
    }

    const store = await prisma.store.update({
      where: { id: request.params.storeId },
      data: parsed.data,
    });
    return { store };
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/onboarding', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = updateOnboardingStepSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid onboarding step.' } });
    }

    const resolvedStep = parsed.data.stepSlug
      ? onboardingStepToIndex(parsed.data.stepSlug)
      : parsed.data.step!;

    const store = await prisma.store.update({
      where: { id: request.params.storeId },
      data: { onboardingStep: resolvedStep },
    });
    return { onboardingStep: store.onboardingStep };
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/hours', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = businessHoursSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid business hours.', fieldErrors: parsed.error.flatten().fieldErrors },
      });
    }

    const store = await prisma.store.update({
      where: { id: request.params.storeId },
      data: { businessHoursJson: parsed.data },
    });
    return { businessHours: store.businessHoursJson };
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/notification-preferences', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId);
    if (!access) return;
    const store = await prisma.store.findUniqueOrThrow({ where: { id: request.params.storeId }, select: { notificationPrefsJson: true } });
    const prefs = notificationPreferencesSchema.parse(store.notificationPrefsJson ?? {});
    return { preferences: prefs };
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/notification-preferences', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = notificationPreferencesSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid notification preferences.' } });
    }
    const store = await prisma.store.update({
      where: { id: request.params.storeId },
      data: { notificationPrefsJson: parsed.data },
    });
    return { preferences: store.notificationPrefsJson };
  });

  app.post<{ Params: { storeId: string } }>(
    '/api/v1/stores/:storeId/notification-preferences/test-email',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const store = await prisma.store.findUniqueOrThrow({
        where: { id: request.params.storeId },
        select: { name: true },
      });

      const body = (request.body ?? {}) as { email?: string };
      const recipient = (body.email?.trim() || access.user.email || '').trim();
      if (!recipient || !recipient.includes('@')) {
        return reply.status(400).send({
          error: { code: 'VALIDATION_ERROR', message: 'A valid recipient email is required.' },
        });
      }

      try {
        const result = await sendMerchantTestEmail({
          to: recipient,
          storeName: store.name,
        });
        return {
          ...result,
          recipient,
        };
      } catch (err) {
        return reply.status(502).send({
          error: {
            code: 'EMAIL_DELIVERY_FAILED',
            message: err instanceof Error ? err.message : 'Failed to send test email.',
          },
        });
      }
    }
  );

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/guardrails', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;
    const store = await prisma.store.findUniqueOrThrow({ where: { id: request.params.storeId }, select: { aiGuardrailsJson: true } });
    const guardrails = aiGuardrailsSchema.parse(store.aiGuardrailsJson ?? {});
    return { guardrails };
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/guardrails', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const parsed = aiGuardrailsSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid AI guardrails settings.' } });
    }
    const store = await prisma.store.update({
      where: { id: request.params.storeId },
      data: { aiGuardrailsJson: parsed.data },
    });
    return { guardrails: store.aiGuardrailsJson };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/go-live', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const { isLive } = (request.body ?? {}) as { isLive?: boolean };
    const store = await prisma.store.update({
      where: { id: request.params.storeId },
      data: { isLive: Boolean(isLive) },
    });
    return { isLive: store.isLive };
  });

  const sandboxChatHandler = async (request: any, reply: any) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const { message, history = [] } = (request.body ?? {}) as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    };
    if (!message) return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Message is required.' } });

    const sandboxCustomer = await prisma.customer.upsert({
      where: { storeId_phoneNumber: { storeId: request.params.storeId, phoneNumber: 'sandbox_owner' } },
      update: {},
      create: { storeId: request.params.storeId, phoneNumber: 'sandbox_owner', name: 'Test Buyer' },
    });
    const conv = await prisma.conversation.upsert({
      where: { storeId_customerId_channel: { storeId: request.params.storeId, customerId: sandboxCustomer.id, channel: 'SANDBOX' } },
      update: {},
      create: { storeId: request.params.storeId, customerId: sandboxCustomer.id, channel: 'SANDBOX', state: 'BUSINESS_ACTIVE' },
    });

    const out = await VenddlySalesAgent.run({
      storeId: request.params.storeId,
      customerId: sandboxCustomer.id,
      conversationId: conv.id,
      incomingText: message,
      recentMessages: history,
    });

    return { reply: out.replyText, toolCalls: out.toolNamesUsed };
  };

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/sandbox/chat', sandboxChatHandler);
  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/ai/sandbox', sandboxChatHandler);

  // WhatsApp connection & pairing
  app.get<{ Params: { storeId: string } }>(
    '/api/v1/stores/:storeId/whatsapp/status',
    async (request, reply): Promise<WhatsAppStatusResponse | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId);
      if (!access) return;
      const conn = await prisma.whatsAppConnection.findFirst({ where: { storeId: request.params.storeId } });
      return {
        status: conn?.status ?? 'DISCONNECTED',
        phoneNumber: conn?.phoneNumber ?? null,
        qrCode: conn?.qrCode ?? null,
        pairingCode: conn?.pairingCode ?? null,
        lastConnectedAt: conn?.lastConnectedAt ? conn.lastConnectedAt.toISOString() : null,
        contactSyncDone: conn?.contactSyncDone ?? false,
      };
    },
  );

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/whatsapp/pair', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    const { mode = 'QR', phoneNumber } = (request.body ?? {}) as { mode?: 'QR' | 'PAIRING_CODE'; phoneNumber?: string };
    // Clear any stale pairingCode immediately if merchant edited their phone number
    await prisma.whatsAppConnection.updateMany({
      where: { storeId: request.params.storeId },
      data: { status: 'PAIRING', pairingCode: null, qrCode: null },
    });
    await redis.publish(
      'venddly:fleet:control',
      JSON.stringify({
        action: mode === 'PAIRING_CODE' && phoneNumber ? 'pair_code' : 'start',
        storeId: request.params.storeId,
        phoneNumber,
      }),
    );
    return { status: 'PAIRING' };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/whatsapp/reset', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
    if (!access) return;

    await redis.publish('venddly:fleet:control', JSON.stringify({ action: 'stop', storeId: request.params.storeId }));
    await prisma.whatsAppAuthKey.deleteMany({ where: { storeId: request.params.storeId } });
    await redis.del(`wa_auth:${request.params.storeId}`);
    await prisma.whatsAppConnection.updateMany({
      where: { storeId: request.params.storeId },
      data: { status: 'DISCONNECTED', qrCode: null, pairingCode: null },
    });
    return { ok: true };
  });

  // Synced contacts & Ignore list
  app.get<{ Params: { storeId: string }; Querystring: { q?: string } }>(
    '/api/v1/stores/:storeId/contacts/synced',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const q = request.query.q?.trim();
      const [contacts, ignored] = await Promise.all([
        prisma.syncedContact.findMany({
          where: {
            storeId: request.params.storeId,
            ...(q ? { OR: [{ displayName: { contains: q, mode: 'insensitive' } }, { phoneNumber: { contains: q } }] } : {}),
          },
          take: 100,
        }),
        prisma.ignoredContact.findMany({ where: { storeId: request.params.storeId }, select: { phoneNumber: true, whatsappLid: true } }),
      ]);

      const ignoredPhones = new Set(ignored.map((i) => i.phoneNumber).filter(Boolean));
      const ignoredLids = new Set(ignored.map((i) => i.whatsappLid).filter(Boolean));

      return {
        items: contacts.map((c) => ({
          id: c.id,
          displayName: c.displayName,
          phoneNumber: c.phoneNumber,
          whatsappLid: c.whatsappLid,
          isIgnored: Boolean(
            (c.phoneNumber && ignoredPhones.has(c.phoneNumber)) ||
              (c.whatsappLid && ignoredLids.has(c.whatsappLid)),
          ),
        })),
      };
    },
  );

  app.get<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/ignore-list', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
    if (!access) return;
    const items = await prisma.ignoredContact.findMany({
      where: { storeId: request.params.storeId },
      orderBy: { createdAt: 'desc' },
    });
    return { items };
  });

  app.post<{ Params: { storeId: string } }>('/api/v1/stores/:storeId/ignore-list', async (request, reply) => {
    const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
    if (!access) return;

    const parsed = ignoreContactsBulkSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid contacts list.' } });
    }

    let addedCount = 0;
    for (const c of parsed.data.contacts) {
      const lid = c.whatsappLid ? normalizeWhatsAppLid(c.whatsappLid) : isWhatsAppLid(c.phoneNumber) ? normalizeWhatsAppLid(c.phoneNumber) : null;
      const phone = !isWhatsAppLid(c.phoneNumber) ? normalizePhoneNumber(c.phoneNumber) : null;
      if (!phone && !lid) continue;

      await prisma.ignoredContact
        .create({
          data: { storeId: request.params.storeId, phoneNumber: phone, whatsappLid: lid, displayName: c.displayName ?? null },
        })
        .then(() => {
          addedCount++;
        })
        .catch(() => {});
    }
    return { addedCount };
  });

  app.delete<{ Params: { storeId: string; contactId: string } }>(
    '/api/v1/stores/:storeId/ignore-list/:contactId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;
      await prisma.ignoredContact.deleteMany({
        where: { id: request.params.contactId, storeId: request.params.storeId },
      });
      return { ok: true };
    },
  );
}
