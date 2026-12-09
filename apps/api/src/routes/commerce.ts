import type { FastifyInstance } from 'fastify';
import { prisma } from '@venddly/db';
import {
  formatNairaFromKobo,
  isValidMerchantOrderTransition,
  ORDER_STATUSES,
  RISK_STAGE_CONFIGS,
  updateOrderStatusSchema,
  type ConversationDetailResponse,
  type ConversationSummary,
  type OrderDetailResponse,
  type OrderStatus,
  type OrderSummary,
  type Paginated,
} from '@venddly/shared';
import { computeSplitTransaction, PaystackService } from '@venddly/payments';
import { outboundQueue, publishStoreEvent } from '@venddly/workers';
import { createR2PresignedPutUrl, validateUploadRequest } from '../lib/r2';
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
                feedback: lastMsg.feedback === 'UP' || lastMsg.feedback === 'DOWN' ? lastMsg.feedback : null,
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
                updatedAt: conversation.customer.cart.updatedAt.toISOString(),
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
          feedback: m.feedback === 'UP' || m.feedback === 'DOWN' ? m.feedback : null,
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

      const { action } = (request.body ?? {}) as { action?: string };
      if (action !== 'TAKEOVER' && action !== 'RESUME_AI') {
        return reply.status(400).send({
          error: { code: 'VALIDATION_ERROR', message: 'action must be TAKEOVER or RESUME_AI.' },
        });
      }

      const existing = await prisma.conversation.findFirst({
        where: { id: request.params.conversationId, storeId: request.params.storeId },
        select: { id: true },
      });
      if (!existing) {
        return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Conversation not found.' } });
      }

      const isTakeover = action === 'TAKEOVER';
      const updated = await prisma.conversation.update({
        where: { id: existing.id },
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

      const existingMsg = await prisma.message.findFirst({
        where: { id: request.params.messageId, conversation: { storeId: request.params.storeId } },
        select: { id: true },
      });
      if (!existingMsg) {
        return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Message not found.' } });
      }

      const message = await prisma.message.update({ where: { id: existingMsg.id }, data: { feedback } });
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
    async (request, reply): Promise<Paginated<OrderSummary> | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const limit = Math.min(50, Math.max(1, Number(request.query.limit || 25)));
      const validSet = new Set<string>(ORDER_STATUSES);
      const statuses = (request.query.status ?? '')
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter((s): s is OrderStatus => validSet.has(s));

      const rows = await prisma.order.findMany({
        where: {
          storeId: request.params.storeId,
          ...(statuses.length > 0 ? { status: { in: statuses } } : {}),
        },
        include: { customer: { select: { id: true, name: true, phoneNumber: true } } },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(request.query.cursor ? { cursor: { id: request.query.cursor }, skip: 1 } : {}),
      });

      const hasMore = rows.length > limit;
      const sliced = hasMore ? rows.slice(0, limit) : rows;
      const items: OrderSummary[] = sliced.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        trackingToken: o.trackingToken,
        storeId: o.storeId,
        customerId: o.customerId,
        status: o.status,
        subtotalKobo: o.subtotalKobo,
        deliveryFeeKobo: o.deliveryFeeKobo,
        totalKobo: o.totalKobo,
        requiresApproval: o.requiresApproval,
        approvalReason: o.approvalReason,
        paidAt: o.paidAt ? o.paidAt.toISOString() : null,
        createdAt: o.createdAt.toISOString(),
        customer: o.customer,
      }));
      return { items, nextCursor: hasMore ? (sliced[sliced.length - 1]?.id ?? null) : null };
    },
  );

  app.get<{ Params: { storeId: string; orderId: string } }>(
    '/api/v1/stores/:storeId/orders/:orderId',
    async (request, reply): Promise<OrderDetailResponse | undefined> => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const order = await prisma.order.findFirst({
        where: { id: request.params.orderId, storeId: request.params.storeId },
        include: {
          items: { include: { variant: { select: { label: true } } } },
          customer: true,
          refunds: { orderBy: { createdAt: 'desc' } },
          disputes: { orderBy: { createdAt: 'desc' } },
          reservation: true,
        },
      });
      if (!order) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order not found.' } });

      return {
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          trackingToken: order.trackingToken,
          storeId: order.storeId,
          customerId: order.customerId,
          status: order.status,
          subtotalKobo: order.subtotalKobo,
          deliveryFeeKobo: order.deliveryFeeKobo,
          totalKobo: order.totalKobo,
          requiresApproval: order.requiresApproval,
          approvalReason: order.approvalReason,
          paidAt: order.paidAt ? order.paidAt.toISOString() : null,
          createdAt: order.createdAt.toISOString(),
          customer: {
            id: order.customer.id,
            name: order.customer.name,
            phoneNumber: order.customer.phoneNumber,
          },
          deliveryAddress: order.deliveryAddress,
          paymentLink: order.paymentLink,
          riderName: order.riderName,
          riderPhone: order.riderPhone,
          deliveredAt: order.deliveredAt ? order.deliveredAt.toISOString() : null,
          reservation: order.reservation
            ? {
                expiresAt: order.reservation.expiresAt.toISOString(),
                released: order.reservation.released,
              }
            : null,
        },
        items: order.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          variantId: item.variantId,
          name: item.name,
          variantLabel: item.variant?.label ?? null,
          quantity: item.quantity,
          unitPriceKobo: item.priceKobo,
        })),
        customer: {
          id: order.customer.id,
          name: order.customer.name,
          phoneNumber: order.customer.phoneNumber,
          whatsappLid: order.customer.whatsappLid,
        },
        refunds: order.refunds.map((r) => ({
          id: r.id,
          orderId: r.orderId,
          amountKobo: r.amountKobo,
          isPostPayout: r.isPostPayout,
          debtCreatedKobo: r.debtCreatedKobo,
          refundReference: r.refundReference,
          reason: r.reason,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        })),
        disputes: order.disputes.map((d) => ({
          id: d.id,
          orderId: d.orderId,
          amountKobo: d.amountKobo,
          reason: d.reason,
          status: d.status,
          evidenceUrls: d.evidenceUrls,
          dueAt: d.respondBy ? d.respondBy.toISOString() : null,
          createdAt: d.createdAt.toISOString(),
        })),
      };
    },
  );

  // Resend payment link to buyer via WhatsApp
  app.post<{ Params: { storeId: string; orderId: string } }>(
    '/api/v1/stores/:storeId/orders/:orderId/resend-payment-link',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER', 'SALES_REP']);
      if (!access) return;

      const order = await prisma.order.findFirst({
        where: { id: request.params.orderId, storeId: request.params.storeId },
        include: { customer: true, store: { select: { name: true } } },
      });
      if (!order) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order not found.' } });
      if (order.status !== 'PENDING_PAYMENT') {
        return reply.status(409).send({ error: { code: 'ORDER_NOT_UNPAID', message: 'Only unpaid orders can resend a payment link.' } });
      }
      if (!order.paymentLink) {
        return reply.status(400).send({ error: { code: 'NO_PAYMENT_LINK', message: 'This order does not have a payment link yet.' } });
      }

      const replyJid = order.customer.phoneNumber
        ? `${order.customer.phoneNumber}@s.whatsapp.net`
        : order.customer.whatsappLid;
      if (replyJid) {
        await outboundQueue.add(`resend-pay:${order.id}:${Date.now()}`, {
          storeId: request.params.storeId,
          channel: 'WHATSAPP',
          replyJid,
          content: `Here is your payment link for ${order.store.name} order ${order.orderNumber} (${formatNairaFromKobo(order.totalKobo)}): ${order.paymentLink}`,
        });
      }

      return { ok: true, sentAt: new Date().toISOString(), paymentLink: order.paymentLink };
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

      const { action } = (request.body ?? {}) as { action?: 'SPLIT_PAYMENT' | 'CANCEL' | 'REQUEST_HIGHER_LIMIT' };
      if (action !== 'SPLIT_PAYMENT' && action !== 'CANCEL' && action !== 'REQUEST_HIGHER_LIMIT') {
        return reply.status(400).send({
          error: { code: 'VALIDATION_ERROR', message: 'action must be SPLIT_PAYMENT, CANCEL, or REQUEST_HIGHER_LIMIT.' },
        });
      }

      const order = await prisma.order.findFirst({
        where: { id: request.params.orderId, storeId: request.params.storeId, status: 'PENDING_APPROVAL' },
        include: { store: true },
      });
      if (!order) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Order awaiting approval not found.' } });

      if (action === 'REQUEST_HIGHER_LIMIT') {
        await prisma.notification.create({
          data: {
            storeId: request.params.storeId,
            type: 'LIMIT_RAISE_REQUESTED',
            title: `Higher limit requested for order ${order.orderNumber}`,
            body: 'We will review your store history and update your limit shortly.',
            dataJson: { orderId: order.id, totalKobo: order.totalKobo, currentStage: order.store.riskStage },
          },
        });
        return { order, limitRaiseRequested: true };
      }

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

  // Chargeback / Dispute Proof Upload URL (Cloudflare R2)
  app.post<{ Params: { storeId: string; disputeId: string } }>(
    '/api/v1/stores/:storeId/disputes/:disputeId/upload-url',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const existing = await prisma.dispute.findFirst({
        where: { id: request.params.disputeId, storeId: request.params.storeId },
        select: { id: true },
      });
      if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Dispute not found.' } });

      const { contentType = '', sizeBytes = 0 } = (request.body ?? {}) as { contentType?: string; sizeBytes?: number };
      const check = validateUploadRequest(contentType, sizeBytes);
      if (!check.ok) {
        return reply.status(400).send({ error: { code: 'INVALID_UPLOAD', message: check.message } });
      }

      const objectKey = `stores/${request.params.storeId}/disputes/${existing.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${check.ext}`;
      return createR2PresignedPutUrl({ objectKey, contentType });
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

  // Accept Dispute (merchant concedes refund / chargeback)
  app.post<{ Params: { storeId: string; disputeId: string } }>(
    '/api/v1/stores/:storeId/disputes/:disputeId/accept',
    async (request, reply) => {
      const access = await requireStoreRole(request, reply, request.params.storeId, ['OWNER']);
      if (!access) return;

      const existing = await prisma.dispute.findFirst({
        where: { id: request.params.disputeId, storeId: request.params.storeId },
        include: { order: true },
      });
      if (!existing) return reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Dispute not found.' } });

      const isPostPayout = Boolean(
        existing.order.paidAt && Date.now() - existing.order.paidAt.getTime() > 24 * 60 * 60 * 1000,
      );
      const debtCreatedKobo = isPostPayout ? existing.amountKobo : 0;

      const dispute = await prisma.$transaction(async (tx) => {
        const updated = await tx.dispute.update({
          where: { id: existing.id },
          data: { status: 'LOST' },
        });
        await tx.order.update({
          where: { id: existing.orderId },
          data: { status: 'REFUNDED' },
        });
        if (debtCreatedKobo > 0) {
          await tx.store.update({
            where: { id: request.params.storeId },
            data: { outstandingDebtKobo: { increment: debtCreatedKobo } },
          });
        }
        return updated;
      });

      await publishStoreEvent(request.params.storeId, 'order.updated', {
        orderId: existing.orderId,
        status: 'REFUNDED',
      });

      return { dispute, debtCreatedKobo };
    },
  );
}
