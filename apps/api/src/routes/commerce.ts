import type { FastifyInstance } from 'fastify';
import { prisma } from '@venddly/db';
import {
  isValidMerchantOrderTransition,
  RISK_STAGE_CONFIGS,
  updateOrderStatusSchema,
  type ConversationDetailResponse,
  type ConversationSummary,
  type Paginated,
} from '@venddly/shared';
import { computeSplitTransaction, PaystackService } from '@venddly/payments';
import { outboundQueue, publishStoreEvent } from '@venddly/workers';
import { requireStoreRole } from '../middleware/auth';

export async function registerCommerceRoutes(app: FastifyInstance) {
  // Conversations & Inbox
  app.get<{ Params: { storeId: string }; Querystring: { filter?: string; q?: string; cursor?: string; limit?: string } }>(
    '/api/v1/stores/:storeId/conversations',
    async (request, reply): Promise<Paginated<ConversationSummary> | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const limit = Math.min(50, Math.max(1, Number(request.query.limit || 25)));
      const filter = request.query.filter;

      const rows = await prisma.conversation.findMany({
        where: {
          storeId: request.params.storeId,
          state: filter === 'NEEDS_YOU' ? 'HANDOFF' : { not: 'PERSONAL' },
        },
        include: {
          customer: {
            select: {
              id: true,
              name: true,
              phoneNumber: true,
              whatsappLid: true,
              orders: {
                where: { storeId: request.params.storeId },
                orderBy: { createdAt: 'desc' },
                take: 1,
                select: { status: true, totalKobo: true },
              },
            },
          },
          messages: { orderBy: { createdAt: 'desc' }, take: 1 },
        },
        orderBy: { lastMessageAt: 'desc' },
        take: limit + 1,
        ...(request.query.cursor ? { cursor: { id: request.query.cursor }, skip: 1 } : {}),
      });

      const hasMore = rows.length > limit;
      const sliced = hasMore ? rows.slice(0, limit) : rows;
      const items: ConversationSummary[] = sliced.map((c) => {
        const lastMsg = c.messages[0] ?? null;
        const latestOrder = c.customer.orders[0] ?? null;
        return {
          id: c.id,
          storeId: c.storeId,
          customerId: c.customerId,
          channel: c.channel,
          state: c.state,
          aiPausedUntil: c.aiPausedUntil ? c.aiPausedUntil.toISOString() : null,
          aiPausedReason: c.aiPausedReason,
          handoffReason: c.state === 'HANDOFF' ? (c.aiPausedReason ?? 'Needs merchant reply') : null,
          latestOrder: latestOrder ? { status: latestOrder.status, totalKobo: latestOrder.totalKobo } : null,
          lastMessageAt: c.lastMessageAt.toISOString(),
          customer: {
            id: c.customer.id,
            name: c.customer.name,
            phoneNumber: c.customer.phoneNumber,
            whatsappLid: c.customer.whatsappLid,
          },
          lastMessage: lastMsg
            ? {
                id: lastMsg.id,
                conversationId: lastMsg.conversationId,
                sender: lastMsg.sender,
                content: lastMsg.content,
                mediaUrl: lastMsg.mediaUrl,
                mediaType: lastMsg.mediaType,
                feedback: lastMsg.feedback,
                createdAt: lastMsg.createdAt.toISOString(),
              }
            : null,
        };
      });

      return { items, nextCursor: hasMore ? (sliced[sliced.length - 1]?.id ?? null) : null };
    },
  );

  app.get<{ Params: { storeId: string; conversationId: string } }>(
    '/api/v1/stores/:storeId/conversations/:conversationId',
    async (request, reply): Promise<ConversationDetailResponse | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const conversation = await prisma.conversation.findFirst({
        where: { id: request.params.conversationId, storeId: request.params.storeId },
        include: {
          customer: {
            include: {
              cart: { include: { items: { include: { product: true, variant: true } } } },
              orders: {
                where: { storeId: request.params.storeId },
                orderBy: { createdAt: 'desc' },
                take: 1,
                select: { id: true, orderNumber: true, status: true, totalKobo: true, createdAt: true },
              },
            },
          },
          messages: { orderBy: { createdAt: 'asc' }, take: 100 },
        },
      });
      if (!conversation) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });

      const latestOrder = conversation.customer.orders[0] ?? null;
      return {
        conversation: {
          id: conversation.id,
          storeId: conversation.storeId,
          customerId: conversation.customerId,
          channel: conversation.channel,
          state: conversation.state,
          aiPausedUntil: conversation.aiPausedUntil ? conversation.aiPausedUntil.toISOString() : null,
          aiPausedReason: conversation.aiPausedReason,
          handoffReason: conversation.state === 'HANDOFF' ? (conversation.aiPausedReason ?? 'Needs merchant reply') : null,
          lastMessageAt: conversation.lastMessageAt.toISOString(),
          customer: {
            id: conversation.customer.id,
            name: conversation.customer.name,
            phoneNumber: conversation.customer.phoneNumber,
            whatsappLid: conversation.customer.whatsappLid,
            optedOut: Boolean(conversation.customer.optedOutAt),
            notes: conversation.customer.notes,
            tags: conversation.customer.tags,
          },
          latestOrder: latestOrder
            ? {
                id: latestOrder.id,
                orderNumber: latestOrder.orderNumber,
                status: latestOrder.status,
                totalKobo: latestOrder.totalKobo,
                createdAt: latestOrder.createdAt.toISOString(),
              }
            : null,
          cart: conversation.customer.cart
            ? {
                id: conversation.customer.cart.id,
                status: conversation.customer.cart.status,
                reservedUntil: conversation.customer.cart.reservedUntil
                  ? conversation.customer.cart.reservedUntil.toISOString()
                  : null,
                items: conversation.customer.cart.items.map((item) => ({
                  id: item.id,
                  productId: item.productId,
                  productName: item.product.name,
                  variantId: item.variantId,
                  variantLabel: item.variant?.label ?? null,
                  quantity: item.quantity,
                  unitPriceKobo: item.variant?.priceKobo ?? item.product.priceKobo,
                })),
              }
            : null,
        },
        messages: conversation.messages.map((m) => ({
          id: m.id,
          conversationId: m.conversationId,
          sender: m.sender,
          content: m.content,
          mediaUrl: m.mediaUrl,
          mediaType: m.mediaType,
          feedback: m.feedback,
          createdAt: m.createdAt.toISOString(),
        })),
      };
    },
  );

  // Block number from Inbox "Chat options" (silences AI + adds to ignore list)
  app.post<{ Params: { storeId: string; conversationId: string } }>(
    '/api/v1/stores/:storeId/conversations/:conversationId/block',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const conversation = await prisma.conversation.findFirst({
        where: { id: request.params.conversationId, storeId: request.params.storeId },
        include: { customer: true },
      });
      if (!conversation) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });

      const { customer } = conversation;
      await prisma.$transaction([
        prisma.customer.update({
          where: { id: customer.id },
          data: { optedOutAt: new Date() },
        }),
        prisma.conversation.update({
          where: { id: conversation.id },
          data: { state: 'OPTED_OUT', aiPausedReason: 'BLOCKED_BY_MERCHANT' },
        }),
      ]);

      if (customer.phoneNumber) {
        await prisma.ignoredContact.upsert({
          where: { storeId_phoneNumber: { storeId: request.params.storeId, phoneNumber: customer.phoneNumber } },
          update: { displayName: customer.name ?? undefined },
          create: {
            storeId: request.params.storeId,
            phoneNumber: customer.phoneNumber,
            whatsappLid: customer.whatsappLid,
            displayName: customer.name,
            source: 'MANUAL_BLOCK',
          },
        });
      }

      await publishStoreEvent(request.params.storeId, 'conversation.updated', {
        conversationId: conversation.id,
        state: 'OPTED_OUT',
        blocked: true,
      });

      return { blocked: true, conversationId: conversation.id };
    },
  );

  app.post<{ Params: { storeId: string; conversationId: string } }>(
    '/api/v1/stores/:storeId/conversations/:conversationId/messages',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const { content, mediaUrl } = (request.body ?? {}) as { content?: string; mediaUrl?: string };
      if (!content?.trim()) return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Message content is required.' } });

      const conversation = await prisma.conversation.findFirst({
        where: { id: request.params.conversationId, storeId: request.params.storeId },
        include: { customer: true },
      });
      if (!conversation) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });

      const replyJid = conversation.customer.phoneNumber
        ? `${conversation.customer.phoneNumber}@s.whatsapp.net`
        : conversation.customer.whatsappLid;
      if (!replyJid) {
        return reply.status(400).send({ error: { code: 'NO_DESTINATION', message: 'Customer has no reachable WhatsApp address.' } });
      }

      const message = await prisma.message.create({
        data: { conversationId: conversation.id, sender: 'MERCHANT', content: content.trim(), mediaUrl: mediaUrl ?? null },
      });

      await outboundQueue.add(`manual:${message.id}`, {
        storeId: request.params.storeId,
        channel: 'WHATSAPP',
        replyJid,
        content: content.trim(),
        mediaUrl,
        conversationId: conversation.id,
      });

      await publishStoreEvent(request.params.storeId, 'message.sent', { conversationId: conversation.id, message });
      return { message };
    },
  );

  app.post<{ Params: { storeId: string; conversationId: string } }>(
    '/api/v1/stores/:storeId/conversations/:conversationId/takeover',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const { action } = (request.body ?? {}) as { action?: 'TAKEOVER' | 'RESUME_AI' };
      const isTakeover = action === 'TAKEOVER';

      const updated = await prisma.conversation.update({
        where: { id: request.params.conversationId },
        data: isTakeover
          ? { state: 'PAUSED', aiPausedUntil: new Date('2099-01-01T00:00:00Z'), aiPausedReason: 'MANUAL_TAKEOVER' }
          : { state: 'BUSINESS_ACTIVE', aiPausedUntil: null, aiPausedReason: null },
      });

      await publishStoreEvent(request.params.storeId, 'conversation.updated', {
        conversationId: updated.id,
        state: updated.state,
        aiPausedUntil: updated.aiPausedUntil,
      });
      return { state: updated.state, aiPausedUntil: updated.aiPausedUntil };
    },
  );

  app.post<{ Params: { storeId: string; conversationId: string } }>(
    '/api/v1/stores/:storeId/conversations/:conversationId/mark-personal',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const conv = await prisma.conversation.findFirst({
        where: { id: request.params.conversationId, storeId: request.params.storeId },
        include: { customer: true },
      });
      if (!conv) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });

      await prisma.$transaction([
        prisma.conversation.update({ where: { id: conv.id }, data: { state: 'PERSONAL' } }),
        prisma.ignoredContact.create({
          data: {
            storeId: request.params.storeId,
            phoneNumber: conv.customer.phoneNumber,
            whatsappLid: conv.customer.whatsappLid,
            displayName: conv.customer.name,
            source: 'INBOX',
          },
        }),
      ]).catch(() => {});

      return { ok: true };
    },
  );

  app.post<{ Params: { storeId: string; messageId: string } }>(
    '/api/v1/stores/:storeId/messages/:messageId/feedback',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const { feedback, correction } = (request.body ?? {}) as {
        feedback?: 'UP' | 'DOWN';
        correction?: { triggerTopic: string; instruction: string };
      };
      if (feedback !== 'UP' && feedback !== 'DOWN') {
        return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'feedback must be UP or DOWN.' } });
      }

      const message = await prisma.message.update({ where: { id: request.params.messageId }, data: { feedback } });
      const aiRule =
        feedback === 'DOWN' && correction?.triggerTopic && correction?.instruction
          ? await prisma.aiRule.create({
              data: {
                storeId: request.params.storeId,
                triggerTopic: correction.triggerTopic,
                instruction: correction.instruction,
                sourceMessageId: message.id,
              },
            })
          : undefined;

      return { message, aiRule };
    },
  );

  // Customers CRM
  app.get<{ Params: { storeId: string }; Querystring: { q?: string; cursor?: string; limit?: string } }>(
    '/api/v1/stores/:storeId/customers',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const limit = Math.min(50, Math.max(1, Number(request.query.limit || 25)));
      const q = request.query.q?.trim();
      const items = await prisma.customer.findMany({
        where: {
          storeId: request.params.storeId,
          ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { phoneNumber: { contains: q } }] } : {}),
        },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(request.query.cursor ? { cursor: { id: request.query.cursor }, skip: 1 } : {}),
      });

      const hasMore = items.length > limit;
      const sliced = hasMore ? items.slice(0, limit) : items;
      return { items: sliced, nextCursor: hasMore ? (sliced[sliced.length - 1]?.id ?? null) : null };
    },
  );

  app.get<{ Params: { storeId: string; customerId: string } }>(
    '/api/v1/stores/:storeId/customers/:customerId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const customer = await prisma.customer.findFirst({
        where: { id: request.params.customerId, storeId: request.params.storeId },
        include: {
          orders: { orderBy: { createdAt: 'desc' }, take: 20 },
          conversations: { orderBy: { lastMessageAt: 'desc' }, take: 5 },
        },
      });
      if (!customer) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Customer not found.' } });

      return { customer, orders: customer.orders, recentConversations: customer.conversations };
    },
  );

  // Orders
  app.get<{ Params: { storeId: string }; Querystring: { status?: string; cursor?: string; limit?: string } }>(
    '/api/v1/stores/:storeId/orders',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const limit = Math.min(50, Math.max(1, Number(request.query.limit || 25)));
      const items = await prisma.order.findMany({
        where: {
          storeId: request.params.storeId,
          ...(request.query.status ? { status: request.query.status as never } : {}),
        },
        include: { customer: { select: { id: true, name: true, phoneNumber: true } }, items: true },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(request.query.cursor ? { cursor: { id: request.query.cursor }, skip: 1 } : {}),
      });

      const hasMore = items.length > limit;
      const sliced = hasMore ? items.slice(0, limit) : items;
      return { items: sliced, nextCursor: hasMore ? (sliced[sliced.length - 1]?.id ?? null) : null };
    },
  );

  app.get<{ Params: { storeId: string; orderId: string } }>(
    '/api/v1/stores/:storeId/orders/:orderId',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const order = await prisma.order.findFirst({
        where: { id: request.params.orderId, storeId: request.params.storeId },
        include: { items: true, customer: true, refunds: true, disputes: true },
      });
      if (!order) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order not found.' } });
      return { order, items: order.items, customer: order.customer, refunds: order.refunds, disputes: order.disputes };
    },
  );

  app.patch<{ Params: { storeId: string; orderId: string } }>(
    '/api/v1/stores/:storeId/orders/:orderId/status',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const parsed = updateOrderStatusSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: {
            code: 'INVALID_STATUS',
            message: 'Merchants may only set PROCESSING, OUT_FOR_DELIVERY, DELIVERED, or CANCELED.',
          },
        });
      }

      const existing = await prisma.order.findFirst({
        where: { id: request.params.orderId, storeId: request.params.storeId },
      });
      if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order not found.' } });

      if (!isValidMerchantOrderTransition(existing.status, parsed.data.status)) {
        return reply.status(409).send({
          error: {
            code: 'INVALID_ORDER_TRANSITION',
            message: `Cannot move an order from ${existing.status} to ${parsed.data.status}.`,
          },
        });
      }

      const order = await prisma.order.update({
        where: { id: existing.id },
        data: {
          status: parsed.data.status,
          ...(parsed.data.riderName ? { riderName: parsed.data.riderName } : {}),
          ...(parsed.data.riderPhone ? { riderPhone: parsed.data.riderPhone } : {}),
          ...(parsed.data.status === 'DELIVERED' ? { deliveredAt: new Date() } : {}),
        },
      });

      await publishStoreEvent(request.params.storeId, 'order.updated', { orderId: order.id, status: order.status });
      return { order };
    },
  );

  app.post<{ Params: { storeId: string; orderId: string } }>(
    '/api/v1/stores/:storeId/orders/:orderId/refund',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const { amountKobo, reason = 'Merchant initiated refund' } = (request.body ?? {}) as {
        amountKobo?: number;
        reason?: string;
      };

      const order = await prisma.order.findFirst({
        where: { id: request.params.orderId, storeId: request.params.storeId },
      });
      if (!order || !order.paystackReference) {
        return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Paid Paystack order not found.' } });
      }

      const refundAmount = amountKobo ?? order.totalKobo;
      const isPostPayout = Boolean(order.paidAt && Date.now() - order.paidAt.getTime() > 24 * 60 * 60 * 1000);
      const debtCreatedKobo = isPostPayout ? refundAmount : 0;

      const ps = await PaystackService.createRefund({
        transactionReference: order.paystackReference,
        amountKobo: refundAmount,
        merchantNote: reason,
      });

      const refund = await prisma.$transaction(async (tx) => {
        const created = await tx.refund.create({
          data: {
            storeId: request.params.storeId,
            orderId: order.id,
            amountKobo: refundAmount,
            isPostPayout,
            debtCreatedKobo,
            paystackRefundId: ps.refundId,
            refundReference: `REF-${Date.now().toString(36).toUpperCase()}`,
            reason,
          },
        });
        if (debtCreatedKobo > 0) {
          await tx.store.update({
            where: { id: request.params.storeId },
            data: { outstandingDebtKobo: { increment: debtCreatedKobo } },
          });
        }
        return created;
      });

      return { refund, isPostPayout, debtCreatedKobo };
    },
  );

  // Stage-cap Over-Limit Order Approval (Split Payment or Cancel)
  app.post<{ Params: { storeId: string; orderId: string } }>(
    '/api/v1/stores/:storeId/orders/:orderId/approve-cap',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const { action } = (request.body ?? {}) as { action?: 'SPLIT_PAYMENT' | 'CANCEL' };
      if (action !== 'SPLIT_PAYMENT' && action !== 'CANCEL') {
        return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'action must be SPLIT_PAYMENT or CANCEL.' } });
      }

      const order = await prisma.order.findFirst({
        where: { id: request.params.orderId, storeId: request.params.storeId, status: 'PENDING_APPROVAL' },
        include: { store: true },
      });
      if (!order) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order awaiting approval not found.' } });

      if (action === 'CANCEL') {
        const canceled = await prisma.order.update({ where: { id: order.id }, data: { status: 'CANCELED', requiresApproval: false } });
        await publishStoreEvent(request.params.storeId, 'order.updated', { orderId: order.id, status: 'CANCELED' });
        return { order: canceled };
      }

      if (!order.store.paystackSubaccountCode) {
        return reply.status(400).send({ error: { code: 'PAYOUT_NOT_SET', message: 'Set up your payout bank account first.' } });
      }

      const stageCap = RISK_STAGE_CONFIGS[order.store.riskStage].maxSingleItemKobo ?? order.totalKobo;
      const part1 = Math.min(stageCap, Math.ceil(order.totalKobo / 2));
      const part2 = Math.max(0, order.totalKobo - part1);
      const chunks = part2 > 0 ? [part1, part2] : [part1];

      const paymentLinks: string[] = [];
      for (let i = 0; i < chunks.length; i++) {
        const chunkKobo = chunks[i]!;
        const split = computeSplitTransaction({
          orderTotalKobo: chunkKobo,
          platformCutBps: order.store.platformCutBps,
          outstandingDebtKobo: i === 0 ? order.store.outstandingDebtKobo : 0,
        });
        const ps = await PaystackService.initializeSplitCheckout({
          email: `buyer-${order.customerId.slice(0, 8)}@buyers.venddly.app`,
          amountKobo: chunkKobo,
          reference: `${order.orderNumber}-P${i + 1}`,
          subaccountCode: order.store.paystackSubaccountCode,
          transactionChargeKobo: split.totalVenddlyChargeKobo,
          metadata: { orderId: order.id, storeId: order.storeId, installment: i + 1 },
        });
        paymentLinks.push(ps.authorizationUrl);
      }

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: { status: 'PENDING_PAYMENT', requiresApproval: false, paymentLink: paymentLinks[0] ?? null },
      });
      await publishStoreEvent(request.params.storeId, 'order.updated', { orderId: order.id, status: 'PENDING_PAYMENT' });
      return { order: updated, paymentLinks };
    },
  );

  // Chargeback / Dispute Evidence Submission
  app.post<{ Params: { storeId: string; disputeId: string } }>(
    '/api/v1/stores/:storeId/disputes/:disputeId/evidence',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const { evidenceUrls } = (request.body ?? {}) as { evidenceUrls?: string[]; note?: string };
      if (!Array.isArray(evidenceUrls) || evidenceUrls.length === 0) {
        return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Upload at least one piece of delivery or chat evidence.' } });
      }

      const existing = await prisma.dispute.findFirst({
        where: { id: request.params.disputeId, storeId: request.params.storeId },
      });
      if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Dispute not found.' } });

      const dispute = await prisma.dispute.update({
        where: { id: existing.id },
        data: {
          evidenceUrls: [...existing.evidenceUrls, ...evidenceUrls],
          status: 'EVIDENCE_SUBMITTED',
        },
      });
      return { dispute };
    },
  );
}
