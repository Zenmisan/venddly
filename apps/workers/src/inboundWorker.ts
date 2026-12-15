import { Worker } from 'bullmq';
import { expireTrialIfNeeded, prisma } from '@venddly/db';
import { resolveUsageAllocation } from '@venddly/shared';
import { evaluateConversationState, VenddlySalesAgent } from '@venddly/ai-engine';
import { INBOUND_QUEUE, outboundQueue, type InboundMessageJob } from './queues';
import { publishStoreEvent, redis } from './redis';

export function startInboundWorker() {
  return new Worker<InboundMessageJob>(
    INBOUND_QUEUE,
    async (job) => {
      const { storeId, channel, replyJid, customerPhone, customerLid, customerName, whatsappMsgId, content } = job.data;

      const store = await prisma.store.findUnique({
        where: { id: storeId },
        include: { subscription: true },
      });
      if (!store || !store.isLive) return;

      // 1. Check Ignore List ($0 cost)
      const ignored = await prisma.ignoredContact.findFirst({
        where: {
          storeId,
          OR: [
            ...(customerPhone ? [{ phoneNumber: customerPhone }] : []),
            ...(customerLid ? [{ whatsappLid: customerLid }] : []),
          ],
        },
      });
      if (ignored) return;

      // 2. Resolve or create Customer cleanly (never conflating LID and phoneNumber)
      let customer = await prisma.customer.findFirst({
        where: {
          storeId,
          OR: [
            ...(customerPhone ? [{ phoneNumber: customerPhone }] : []),
            ...(customerLid ? [{ whatsappLid: customerLid }] : []),
          ],
        },
      });

      if (!customer) {
        customer = await prisma.customer.create({
          data: {
            storeId,
            phoneNumber: customerPhone ?? null,
            whatsappLid: customerLid ?? null,
            name: customerName ?? null,
          },
        });
      } else if (
        (customerPhone && !customer.phoneNumber) ||
        (customerLid && !customer.whatsappLid) ||
        (customerName && !customer.name)
      ) {
        customer = await prisma.customer.update({
          where: { id: customer.id },
          data: {
            ...(customerPhone && !customer.phoneNumber ? { phoneNumber: customerPhone } : {}),
            ...(customerLid && !customer.whatsappLid ? { whatsappLid: customerLid } : {}),
            ...(customerName && !customer.name ? { name: customerName } : {}),
          },
        });
      }

      // 3. Resolve or create Conversation
      let conversation = await prisma.conversation.upsert({
        where: { storeId_customerId_channel: { storeId, customerId: customer.id, channel } },
        update: { lastMessageAt: new Date() },
        create: { storeId, customerId: customer.id, channel, state: 'NEW' },
      });

      // 4. Evaluate billing allocation (plan -> credits -> headroom -> AI off)
      const now = new Date();
      const { subscription: sub } = await expireTrialIfNeeded(store.subscription, now);
      const creditAgg = await prisma.creditLedgerEntry.aggregate({
        where: {
          storeId,
          remainingCredits: { gt: 0 },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        _sum: { remainingCredits: true },
      });
      const availableCredits = creditAgg._sum.remainingCredits ?? 0;

      const allocation = resolveUsageAllocation({
        tier: sub?.tier ?? 'FREE',
        monthlyAllowanceUsed: sub?.monthlyAllowanceUsed ?? 0,
        borrowedHeadroomUsed: sub?.borrowedHeadroomUsed ?? 0,
        availableCredits,
      });

      const isAiPaused = Boolean(conversation.aiPausedUntil && conversation.aiPausedUntil > now);
      const hasPriorAiReply = Boolean(
        await prisma.message.findFirst({
          where: { conversationId: conversation.id, sender: 'AI' },
          select: { id: true },
        }),
      );
      const webAppUrl = (process.env['WEB_APP_URL'] || 'https://venddly.web.app').replace(/\/$/, '');

      // 5. Run deterministic Conversation State Machine
      const decision = evaluateConversationState({
        text: content,
        currentState: conversation.state,
        chatMode: store.chatMode,
        storeName: store.name,
        customGreeting: store.customGreeting,
        aiAllowedByBilling: allocation.allowAiReply,
        isIgnoredContact: false,
        isAiPaused,
        awayMessageEnabled: store.awayMessageEnabled,
        awayMessageText: store.awayMessageText,
        awayMessageAlreadySent: Boolean(conversation.awayMsgSentAt),
        aiDisclosureSent: hasPriorAiReply,
        buyerPrivacyUrl: `${webAppUrl}/legal/buyer-privacy`,
      });

      // Never store message content for personal chats (Legal Pack Part 4 & Part 7)
      if (decision.nextState === 'PERSONAL') {
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { state: 'PERSONAL' },
        });
        if (decision.action === 'SILENT_IGNORE' && decision.suggestIgnoreContact) {
          await publishStoreEvent(storeId, 'conversation.updated', {
            conversationId: conversation.id,
            state: 'PERSONAL',
            suggestIgnoreContact: true,
            customerId: customer.id,
          });
        }
        return;
      }

      // Persist incoming buyer message for business/active conversations
      const buyerMsg = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          sender: 'BUYER',
          content,
          whatsappMsgId,
        },
      });
      await publishStoreEvent(storeId, 'message.received', {
        conversationId: conversation.id,
        message: buyerMsg,
      });

      if (decision.action === 'SILENT_IGNORE') {
        return;
      }

      if (decision.action === 'SEND_STATIC_REPLY') {
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: {
            state: decision.nextState,
            ...(decision.markAwaySent ? { awayMsgSentAt: new Date() } : {}),
            ...(decision.triggerHandoff ? { aiPausedReason: 'HANDOFF' } : {}),
            ...(decision.clearOptOut ? { aiPausedReason: null, aiPausedUntil: null } : {}),
          },
        });
        if (decision.nextState === 'OPTED_OUT') {
          await prisma.customer.update({
            where: { id: customer.id },
            data: { optedOut: true, optedOutAt: new Date() },
          });
        } else if (decision.clearOptOut) {
          await prisma.customer.update({
            where: { id: customer.id },
            data: { optedOut: false, optedOutAt: null },
          });
        }

        const aiMsg = await prisma.message.create({
          data: { conversationId: conversation.id, sender: 'AI', content: decision.replyText },
        });
        await outboundQueue.add(`static:${whatsappMsgId}`, {
          storeId,
          channel,
          replyJid,
          content: decision.replyText,
          conversationId: conversation.id,
        });
        await publishStoreEvent(storeId, 'message.sent', { conversationId: conversation.id, message: aiMsg });

        if (decision.triggerHandoff) {
          const notif = await prisma.notification.create({
            data: {
              storeId,
              type: 'HANDOFF',
              title: `${customer.name || customer.phoneNumber || 'A customer'} asked for a human`,
              body: content.slice(0, 140),
              dataJson: { conversationId: conversation.id, customerId: customer.id },
            },
          });
          await publishStoreEvent(storeId, 'notification.new', { notification: notif });
        }
        return;
      }

      // 6. Invoke AI Sales Agent
      const recentRows = await prisma.message.findMany({
        where: { conversationId: conversation.id },
        orderBy: { createdAt: 'desc' },
        take: 12,
      });
      const recentMessages = recentRows
        .reverse()
        .slice(0, -1)
        .map((m) => ({
          role: (m.sender === 'BUYER' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.content,
        }));

      const agentResult = await VenddlySalesAgent.run({
        storeId,
        customerId: customer.id,
        conversationId: conversation.id,
        incomingText: content,
        recentMessages,
        rollingSummary: conversation.rollingSummary,
      });

      const prefixParts = [decision.prependDisclosure, decision.prependGreeting].filter(Boolean);
      const finalReply =
        prefixParts.length > 0 ? `${prefixParts.join('\n\n')}\n\n${agentResult.replyText}` : agentResult.replyText;

      // Update conversation state & deduct usage
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          state: agentResult.handoffTriggered ? 'HANDOFF' : 'BUSINESS_ACTIVE',
          ...(agentResult.handoffTriggered ? { aiPausedReason: 'HANDOFF' } : {}),
        },
      });

      if (sub) {
        if (allocation.source === 'PLAN_ALLOWANCE') {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { monthlyAllowanceUsed: { increment: 1 } },
          });
        } else if (allocation.source === 'HEADROOM') {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: {
              borrowedHeadroomUsed: { increment: 1 },
              nextCycleOverageDeduct: { increment: 1 },
            },
          });
        } else if (allocation.source === 'CREDITS') {
          const oldestBatch = await prisma.creditLedgerEntry.findFirst({
            where: {
              storeId,
              remainingCredits: { gt: 0 },
              OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
            },
            orderBy: { expiresAt: 'asc' },
          });
          if (oldestBatch) {
            await prisma.creditLedgerEntry.update({
              where: { id: oldestBatch.id },
              data: { remainingCredits: { decrement: 1 } },
            });
          }
          await prisma.creditLedgerEntry.create({
            data: { storeId, deltaCredits: -1, remainingCredits: 0, reason: 'AI_CONVERSATION' },
          });
        }
      }

      const aiMsg = await prisma.message.create({
        data: { conversationId: conversation.id, sender: 'AI', content: finalReply },
      });

      await outboundQueue.add(`ai:${whatsappMsgId}`, {
        storeId,
        channel,
        replyJid,
        content: finalReply,
        conversationId: conversation.id,
      });

      await publishStoreEvent(storeId, 'message.sent', { conversationId: conversation.id, message: aiMsg });

      if (agentResult.handoffTriggered) {
        const notif = await prisma.notification.create({
          data: {
            storeId,
            type: 'HANDOFF',
            title: `${customer.name || customer.phoneNumber || 'A customer'} needs you`,
            body: content.slice(0, 140),
            dataJson: { conversationId: conversation.id, customerId: customer.id },
          },
        });
        await publishStoreEvent(storeId, 'notification.new', { notification: notif });
      }
    },
    { connection: redis as unknown as { host: string }, concurrency: 5 },
  );
}
