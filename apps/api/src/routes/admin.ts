import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from '@venddly/db';
import { CREDIT_DEFAULTS, formatNairaFromKobo, PLAN_TIERS, STORE_RISK_STAGES, type PlanTier, type StoreRiskStage } from '@venddly/shared';
import { requireAuth } from '../middleware/auth';

export interface AdminActor {
  actorId: string;
  actorEmail: string;
}

export async function requireAdmin(request: FastifyRequest, reply: FastifyReply): Promise<AdminActor | null> {
  const adminKey = process.env['ADMIN_API_KEY']?.trim();
  const headerKey = request.headers['x-admin-key'];
  if (adminKey && typeof headerKey === 'string' && headerKey === adminKey) {
    return { actorId: 'admin-api-key', actorEmail: 'api-key@venddly.internal' };
  }

  const user = await requireAuth(request, reply);
  if (!user) return null;

  const allowedEmails = (process.env['ADMIN_EMAILS'] || 'zenmisan@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const allowedIds = (process.env['ADMIN_USER_IDS'] || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);

  if (allowedEmails.includes(user.email.toLowerCase()) || allowedIds.includes(user.id)) {
    return { actorId: user.id, actorEmail: user.email };
  }

  reply.status(403).send({ error: { code: 'FORBIDDEN', message: 'Admin access required.' } });
  return null;
}

export async function logAdminAction(params: {
  actor: AdminActor;
  action: string;
  targetType: string;
  targetId: string;
  storeId?: string | null;
  reason?: string | null;
  details?: Record<string, unknown>;
}) {
  await prisma.adminAuditLog.create({
    data: {
      actorId: params.actor.actorId,
      actorEmail: params.actor.actorEmail,
      action: params.action,
      targetType: params.targetType,
      targetId: params.targetId,
      storeId: params.storeId ?? null,
      reason: params.reason ?? null,
      ...(params.details ? { detailsJson: params.details as object } : {}),
    },
  });
}

export async function registerAdminRoutes(app: FastifyInstance) {
  // 1. Stores: list/search, detail, suspend/unsuspend, pause AI, move risk stage, notes (#42.1)
  app.get<{ Querystring: { q?: string; suspended?: string } }>('/api/v1/admin/stores', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const q = request.query.q?.trim();
    const suspended = request.query.suspended;
    const stores = await prisma.store.findMany({
      where: {
        ...(suspended === 'true' ? { isSuspended: true } : suspended === 'false' ? { isSuspended: false } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { slug: { contains: q, mode: 'insensitive' } }] } : {}),
      },
      include: {
        subscription: true,
        members: { where: { role: 'OWNER' }, include: { user: { select: { email: true, name: true } } }, take: 1 },
        _count: { select: { products: { where: { deletedAt: null } }, disputes: { where: { status: 'OPEN' } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return {
      items: stores.map((s) => ({
        id: s.id,
        name: s.name,
        slug: s.slug,
        ownerEmail: s.members[0]?.user.email ?? null,
        ownerName: s.members[0]?.user.name ?? null,
        isLive: s.isLive,
        aiPausedManually: s.aiPausedManually,
        isSuspended: s.isSuspended,
        suspendedReason: s.suspendedReason,
        riskStage: s.riskStage,
        outstandingDebtKobo: s.outstandingDebtKobo,
        planTier: s.subscription?.tier ?? 'FREE',
        planStatus: s.subscription?.status ?? 'ACTIVE',
        productCount: s._count.products,
        openDisputesCount: s._count.disputes,
        adminNotes: s.adminNotes,
        createdAt: s.createdAt.toISOString(),
      })),
    };
  });

  app.get<{ Params: { storeId: string } }>('/api/v1/admin/stores/:storeId', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const store = await prisma.store.findUnique({
      where: { id: request.params.storeId },
      include: {
        subscription: true,
        members: { include: { user: { select: { id: true, email: true, name: true } } } },
        proofDocuments: { orderBy: { createdAt: 'desc' }, take: 25 },
      },
    });
    if (!store) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Store not found.' } });

    const [reports, auditLogs] = await Promise.all([
      prisma.complianceReport.findMany({ where: { storeId: store.id }, orderBy: { createdAt: 'desc' }, take: 20 }),
      prisma.adminAuditLog.findMany({ where: { storeId: store.id }, orderBy: { createdAt: 'desc' }, take: 25 }),
    ]);

    return { store, reports, auditLogs };
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/admin/stores/:storeId', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as {
      isSuspended?: boolean;
      suspendedReason?: string | null;
      aiPausedManually?: boolean;
      riskStage?: StoreRiskStage;
      adminNotes?: string | null;
      reason?: string;
    };

    const existing = await prisma.store.findUnique({ where: { id: request.params.storeId } });
    if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Store not found.' } });

    if (body.riskStage && !STORE_RISK_STAGES.includes(body.riskStage)) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid risk stage.' } });
    }

    const updated = await prisma.store.update({
      where: { id: existing.id },
      data: {
        ...(body.isSuspended !== undefined
          ? { isSuspended: body.isSuspended, isLive: body.isSuspended ? false : existing.isLive }
          : {}),
        ...(body.suspendedReason !== undefined ? { suspendedReason: body.suspendedReason } : {}),
        ...(body.aiPausedManually !== undefined ? { aiPausedManually: body.aiPausedManually } : {}),
        ...(body.riskStage !== undefined ? { riskStage: body.riskStage } : {}),
        ...(body.adminNotes !== undefined ? { adminNotes: body.adminNotes } : {}),
      },
    });

    if (body.isSuspended !== undefined && body.isSuspended !== existing.isSuspended) {
      await prisma.notification.create({
        data: {
          storeId: updated.id,
          type: body.isSuspended ? 'STORE_SUSPENDED' : 'STORE_RESTORED',
          title: body.isSuspended ? 'Your store has been suspended' : 'Your store access has been restored',
          body: body.isSuspended
            ? `Your store was suspended.${body.suspendedReason || body.reason ? ` Reason: ${body.suspendedReason || body.reason}` : ''}`
            : 'Your store suspension has been lifted.',
        },
      });
    }

    await logAdminAction({
      actor: admin,
      action: 'STORE_UPDATED',
      targetType: 'STORE',
      targetId: updated.id,
      storeId: updated.id,
      reason: body.reason || body.suspendedReason || null,
      details: body as Record<string, unknown>,
    });

    return { store: updated };
  });

  // 2. Products: cross-store search, takedown with reason, restore (#42.2)
  app.get<{ Querystring: { q?: string; storeId?: string; categoryId?: string; takenDown?: string } }>(
    '/api/v1/admin/products',
    async (request, reply) => {
      const admin = await requireAdmin(request, reply);
      if (!admin) return;

      const q = request.query.q?.trim();
      const takenDown = request.query.takenDown;
      const items = await prisma.product.findMany({
        where: {
          deletedAt: null,
          ...(request.query.storeId ? { storeId: request.query.storeId } : {}),
          ...(request.query.categoryId ? { categoryId: request.query.categoryId } : {}),
          ...(takenDown === 'true' ? { takenDownAt: { not: null } } : takenDown === 'false' ? { takenDownAt: null } : {}),
          ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }] } : {}),
        },
        include: { store: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });

      return {
        items: items.map((p) => ({
          id: p.id,
          storeId: p.storeId,
          storeName: p.store.name,
          name: p.name,
          categoryId: p.categoryId,
          priceKobo: p.priceKobo,
          isActive: p.isActive,
          takenDownAt: p.takenDownAt ? p.takenDownAt.toISOString() : null,
          takenDownReason: p.takenDownReason,
          createdAt: p.createdAt.toISOString(),
        })),
      };
    },
  );

  app.post<{ Params: { productId: string } }>('/api/v1/admin/products/:productId/takedown', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const { reason } = (request.body ?? {}) as { reason?: string };
    if (!reason?.trim()) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'A takedown reason is required.' } });
    }

    const existing = await prisma.product.findUnique({ where: { id: request.params.productId } });
    if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Product not found.' } });

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: { isActive: false, takenDownAt: new Date(), takenDownReason: reason.trim() },
    });

    await prisma.notification.create({
      data: {
        storeId: updated.storeId,
        type: 'PRODUCT_TAKEDOWN',
        title: `Listing removed: ${updated.name}`,
        body: `This product was removed for breaking Venddly rules. Reason: ${reason.trim()}`,
        dataJson: { productId: updated.id },
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'PRODUCT_TAKEDOWN',
      targetType: 'PRODUCT',
      targetId: updated.id,
      storeId: updated.storeId,
      reason: reason.trim(),
    });

    return { ok: true, product: updated };
  });

  app.post<{ Params: { productId: string } }>('/api/v1/admin/products/:productId/restore', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const { reason } = (request.body ?? {}) as { reason?: string };
    const existing = await prisma.product.findUnique({ where: { id: request.params.productId } });
    if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Product not found.' } });

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: { isActive: true, takenDownAt: null, takenDownReason: null },
    });

    await logAdminAction({
      actor: admin,
      action: 'PRODUCT_RESTORED',
      targetType: 'PRODUCT',
      targetId: updated.id,
      storeId: updated.storeId,
      reason: reason?.trim() || null,
    });

    return { ok: true, product: updated };
  });

  // 3. Reports and complaints (#42.3)
  app.get<{ Querystring: { status?: string; kind?: string } }>('/api/v1/admin/reports', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const items = await prisma.complianceReport.findMany({
      where: {
        ...(request.query.status && request.query.status !== 'ALL' ? { status: request.query.status } : {}),
        ...(request.query.kind ? { kind: request.query.kind } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { items };
  });

  app.post('/api/v1/admin/reports', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as {
      storeId?: string | null;
      productId?: string | null;
      orderId?: string | null;
      kind?: 'BUYER_COMPLAINT' | 'MISUSE_REPORT';
      reporterContact?: string;
      summary?: string;
    };

    if (!body.kind || !body.reporterContact?.trim() || !body.summary?.trim()) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'kind, reporterContact, and summary are required.' } });
    }

    const report = await prisma.complianceReport.create({
      data: {
        storeId: body.storeId ?? null,
        productId: body.productId ?? null,
        orderId: body.orderId ?? null,
        kind: body.kind,
        reporterContact: body.reporterContact.trim(),
        summary: body.summary.trim(),
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'REPORT_CREATED',
      targetType: 'COMPLIANCE_REPORT',
      targetId: report.id,
      storeId: report.storeId,
      reason: body.summary.trim().slice(0, 200),
    });

    return reply.status(201).send({ report });
  });

  app.patch<{ Params: { reportId: string } }>('/api/v1/admin/reports/:reportId', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as {
      status?: 'OPEN' | 'FORWARDED' | 'RESOLVED' | 'DISMISSED';
      forwardToStore?: boolean;
      resolutionNote?: string | null;
    };

    const existing = await prisma.complianceReport.findUnique({ where: { id: request.params.reportId } });
    if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Report not found.' } });

    const nextStatus = body.forwardToStore ? 'FORWARDED' : (body.status ?? existing.status);
    const updated = await prisma.complianceReport.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        ...(body.forwardToStore ? { forwardedAt: new Date() } : {}),
        ...(body.resolutionNote !== undefined ? { resolutionNote: body.resolutionNote } : {}),
      },
    });

    if (body.forwardToStore && updated.storeId) {
      await prisma.notification.create({
        data: {
          storeId: updated.storeId,
          type: 'COMPLAINT_FORWARDED',
          title: updated.kind === 'BUYER_COMPLAINT' ? 'Buyer complaint forwarded to you' : 'Policy report forwarded to you',
          body: updated.summary,
          dataJson: { reportId: updated.id, orderId: updated.orderId, productId: updated.productId },
        },
      });
    }

    await logAdminAction({
      actor: admin,
      action: body.forwardToStore ? 'REPORT_FORWARDED' : 'REPORT_UPDATED',
      targetType: 'COMPLIANCE_REPORT',
      targetId: updated.id,
      storeId: updated.storeId,
      reason: body.resolutionNote ?? null,
    });

    return { report: updated };
  });

  // 4. Disputes, direct refunds & itemised recovery notices with 14-day dispute window (#42.4)
  app.get('/api/v1/admin/disputes', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const [disputes, recoveryNotices] = await Promise.all([
      prisma.dispute.findMany({
        include: {
          store: { select: { id: true, name: true } },
          order: { select: { id: true, orderNumber: true, totalKobo: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.recoveryNotice.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
    ]);

    return { disputes, recoveryNotices };
  });

  app.post<{ Params: { orderId: string } }>('/api/v1/admin/orders/:orderId/direct-refund', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const { reason, amountKobo } = (request.body ?? {}) as { reason?: string; amountKobo?: number };
    if (!reason?.trim()) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'A refund reason is required.' } });
    }

    const order = await prisma.order.findUnique({ where: { id: request.params.orderId } });
    if (!order) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order not found.' } });

    const refundAmount = amountKobo && amountKobo > 0 ? Math.min(amountKobo, order.totalKobo) : order.totalKobo;
    const deadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const [refund, notice] = await prisma.$transaction([
      prisma.refund.create({
        data: {
          storeId: order.storeId,
          orderId: order.id,
          refundReference: `ADM-REF-${Date.now().toString(36).toUpperCase()}`,
          amountKobo: refundAmount,
          reason: reason.trim(),
          status: 'SUCCESSFUL',
        },
      }),
      prisma.recoveryNotice.create({
        data: {
          storeId: order.storeId,
          orderId: order.id,
          amountKobo: refundAmount,
          reason: reason.trim(),
          itemsJson: [{ label: `Direct buyer refund on order ${order.orderNumber}`, amountKobo: refundAmount }],
          disputeDeadlineAt: deadline,
        },
      }),
      prisma.order.update({ where: { id: order.id }, data: { status: 'REFUNDED' } }),
      prisma.store.update({ where: { id: order.storeId }, data: { outstandingDebtKobo: { increment: refundAmount } } }),
    ]);

    await prisma.notification.create({
      data: {
        storeId: order.storeId,
        type: 'RECOVERY_NOTICE',
        title: `Itemised recovery notice: ${formatNairaFromKobo(refundAmount)}`,
        body: `Venddly issued a direct buyer refund on ${order.orderNumber}. Reason: ${reason.trim()}. You have 14 days (until ${deadline.toDateString()}) to dispute this notice.`,
        dataJson: { noticeId: notice.id, orderId: order.id },
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'DIRECT_REFUND_AND_RECOVERY',
      targetType: 'ORDER',
      targetId: order.id,
      storeId: order.storeId,
      reason: reason.trim(),
      details: { amountKobo: refundAmount, noticeId: notice.id },
    });

    return reply.status(201).send({ refund, notice });
  });

  app.post('/api/v1/admin/recovery-notices', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as {
      storeId?: string;
      orderId?: string | null;
      amountKobo?: number;
      reason?: string;
      items?: Array<{ label: string; amountKobo: number }>;
    };

    if (!body.storeId || !body.amountKobo || body.amountKobo <= 0 || !body.reason?.trim()) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'storeId, positive amountKobo, and reason are required.' } });
    }

    const deadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const notice = await prisma.recoveryNotice.create({
      data: {
        storeId: body.storeId,
        orderId: body.orderId ?? null,
        amountKobo: body.amountKobo,
        reason: body.reason.trim(),
        itemsJson: body.items ?? [{ label: body.reason.trim(), amountKobo: body.amountKobo }],
        disputeDeadlineAt: deadline,
      },
    });

    await prisma.notification.create({
      data: {
        storeId: body.storeId,
        type: 'RECOVERY_NOTICE',
        title: `Itemised recovery notice: ${formatNairaFromKobo(body.amountKobo)}`,
        body: `${body.reason.trim()}. You have 14 days (until ${deadline.toDateString()}) to review or dispute this notice.`,
        dataJson: { noticeId: notice.id },
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'RECOVERY_NOTICE_SENT',
      targetType: 'RECOVERY_NOTICE',
      targetId: notice.id,
      storeId: body.storeId,
      reason: body.reason.trim(),
      details: { amountKobo: body.amountKobo },
    });

    return reply.status(201).send({ notice });
  });

  app.patch<{ Params: { noticeId: string } }>('/api/v1/admin/recovery-notices/:noticeId', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as {
      status?: 'SENT' | 'DISPUTED' | 'SETTLED' | 'WAIVED';
      merchantResponse?: string | null;
      reason?: string;
    };

    const existing = await prisma.recoveryNotice.findUnique({ where: { id: request.params.noticeId } });
    if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Recovery notice not found.' } });

    const updated = await prisma.recoveryNotice.update({
      where: { id: existing.id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.merchantResponse !== undefined ? { merchantResponse: body.merchantResponse } : {}),
      },
    });

    if (body.status === 'WAIVED' && existing.status !== 'WAIVED') {
      const store = await prisma.store.findUnique({ where: { id: existing.storeId } });
      if (store) {
        await prisma.store.update({
          where: { id: store.id },
          data: { outstandingDebtKobo: Math.max(0, store.outstandingDebtKobo - existing.amountKobo) },
        });
      }
    }

    await logAdminAction({
      actor: admin,
      action: 'RECOVERY_NOTICE_UPDATED',
      targetType: 'RECOVERY_NOTICE',
      targetId: updated.id,
      storeId: updated.storeId,
      reason: body.reason || body.merchantResponse || null,
      details: { status: updated.status },
    });

    return { notice: updated };
  });

  // 5. Billing: grant/extend/refund credits and comp/extend plans (#42.5)
  app.post<{ Params: { storeId: string } }>('/api/v1/admin/stores/:storeId/credits/grant', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as { credits?: number; expiryDays?: number; reason?: string };
    if (!body.credits || body.credits <= 0 || !body.reason?.trim()) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Positive credits and reason are required.' } });
    }

    const expiryDays = body.expiryDays && body.expiryDays > 0 ? body.expiryDays : CREDIT_DEFAULTS.defaultExpiryDays;
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

    const entry = await prisma.creditLedgerEntry.create({
      data: {
        storeId: request.params.storeId,
        deltaCredits: body.credits,
        remainingCredits: body.credits,
        reason: 'BONUS',
        expiresAt,
      },
    });

    await prisma.notification.create({
      data: {
        storeId: request.params.storeId,
        type: 'CREDITS_GRANTED',
        title: `${body.credits} AI credits added to your account`,
        body: `${body.reason.trim()} (valid until ${expiresAt.toDateString()}).`,
        dataJson: { entryId: entry.id, credits: body.credits },
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'CREDITS_GRANTED',
      targetType: 'CREDIT_LEDGER',
      targetId: entry.id,
      storeId: request.params.storeId,
      reason: body.reason.trim(),
      details: { credits: body.credits, expiryDays },
    });

    return reply.status(201).send({ entry });
  });

  app.patch<{ Params: { storeId: string } }>('/api/v1/admin/stores/:storeId/subscription', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as {
      tier?: PlanTier;
      status?: string;
      currentPeriodEnd?: string | null;
      reason?: string;
    };
    if (!body.reason?.trim()) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'A reason is required.' } });
    }
    if (body.tier && !PLAN_TIERS.includes(body.tier)) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Invalid plan tier.' } });
    }

    const sub = await prisma.subscription.upsert({
      where: { storeId: request.params.storeId },
      update: {
        ...(body.tier ? { tier: body.tier } : {}),
        ...(body.status ? { status: body.status } : {}),
        ...(body.currentPeriodEnd !== undefined
          ? { currentPeriodEnd: body.currentPeriodEnd ? new Date(body.currentPeriodEnd) : null }
          : {}),
      },
      create: {
        storeId: request.params.storeId,
        tier: body.tier ?? 'FREE',
        status: body.status ?? 'ACTIVE',
        currentPeriodEnd: body.currentPeriodEnd ? new Date(body.currentPeriodEnd) : null,
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'SUBSCRIPTION_COMPED_OR_UPDATED',
      targetType: 'SUBSCRIPTION',
      targetId: sub.id,
      storeId: request.params.storeId,
      reason: body.reason.trim(),
      details: { tier: sub.tier, status: sub.status, currentPeriodEnd: sub.currentPeriodEnd },
    });

    return { subscription: sub };
  });

  // 6. Data protection: 30-day rights requests & breach log (#42.6)
  app.get<{ Querystring: { kind?: string; status?: string } }>('/api/v1/admin/data-protection', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const items = await prisma.dataProtectionCase.findMany({
      where: {
        ...(request.query.kind ? { kind: request.query.kind } : {}),
        ...(request.query.status && request.query.status !== 'ALL' ? { status: request.query.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return { items };
  });

  app.post('/api/v1/admin/data-protection', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as {
      storeId?: string | null;
      kind?: 'RIGHTS_REQUEST' | 'BREACH_LOG';
      requesterEmail?: string | null;
      summary?: string;
      dueAt?: string | null;
    };

    if (!body.kind || !body.summary?.trim()) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'kind and summary are required.' } });
    }

    const defaultDueAt = body.kind === 'RIGHTS_REQUEST' ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null;
    const item = await prisma.dataProtectionCase.create({
      data: {
        storeId: body.storeId ?? null,
        kind: body.kind,
        requesterEmail: body.requesterEmail ?? null,
        summary: body.summary.trim(),
        dueAt: body.dueAt ? new Date(body.dueAt) : defaultDueAt,
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'DATA_PROTECTION_CASE_CREATED',
      targetType: 'DATA_PROTECTION_CASE',
      targetId: item.id,
      storeId: item.storeId,
      reason: body.summary.trim().slice(0, 200),
    });

    return reply.status(201).send({ item });
  });

  app.patch<{ Params: { caseId: string } }>('/api/v1/admin/data-protection/:caseId', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const body = (request.body ?? {}) as { status?: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED'; resolutionNote?: string | null };
    const existing = await prisma.dataProtectionCase.findUnique({ where: { id: request.params.caseId } });
    if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Case not found.' } });

    const updated = await prisma.dataProtectionCase.update({
      where: { id: existing.id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.resolutionNote !== undefined ? { resolutionNote: body.resolutionNote } : {}),
      },
    });

    await logAdminAction({
      actor: admin,
      action: 'DATA_PROTECTION_CASE_UPDATED',
      targetType: 'DATA_PROTECTION_CASE',
      targetId: updated.id,
      storeId: updated.storeId,
      reason: body.resolutionNote ?? null,
      details: { status: updated.status },
    });

    return { item: updated };
  });

  // 7. Read-only Admin Audit Log (#42.7)
  app.get<{ Querystring: { storeId?: string; action?: string; limit?: string } }>('/api/v1/admin/audit-log', async (request, reply) => {
    const admin = await requireAdmin(request, reply);
    if (!admin) return;

    const limit = Math.min(200, Math.max(1, Number(request.query.limit || 100)));
    const items = await prisma.adminAuditLog.findMany({
      where: {
        ...(request.query.storeId ? { storeId: request.query.storeId } : {}),
        ...(request.query.action ? { action: request.query.action } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return { items };
  });
}
