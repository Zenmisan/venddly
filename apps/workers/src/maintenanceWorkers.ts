import { Worker } from 'bullmq';
import { expireTrialIfNeeded, prisma } from '@venddly/db';
import { CATEGORY_GRACE_PERIOD_ENDS_AT, getProofTypeLabel } from '@venddly/shared';
import { generateDailyBriefing, indexProductEmbedding } from '@venddly/ai-engine';
import {
  EMBED_PRODUCT_QUEUE,
  RELEASE_RESERVATION_QUEUE,
  type EmbedProductJob,
  type ReleaseReservationJob,
} from './queues';
import { publishStoreEvent, redis } from './redis';
import { sendStoreAlertEmail } from './mailer';

/**
 * Generates 512-dim pgvector embeddings for products & variants on create/update.
 */
export function startEmbedProductWorker() {
  return new Worker<EmbedProductJob>(
    EMBED_PRODUCT_QUEUE,
    async (job) => {
      await indexProductEmbedding(job.data.productId);
    },
    { connection: redis as unknown as { host: string }, concurrency: 3 },
  );
}

/**
 * Releases soft-reserved inventory when a 30-minute checkout window expires unpaid.
 */
export function startReservationWorker() {
  return new Worker<ReleaseReservationJob>(
    RELEASE_RESERVATION_QUEUE,
    async (job) => {
      const { orderId } = job.data;
      const reservation = await prisma.softReservation.findUnique({
        where: { orderId },
        include: { order: { include: { items: true } } },
      });

      if (!reservation || reservation.released) return;
      if (reservation.order.status !== 'PENDING_PAYMENT') {
        await prisma.softReservation.update({ where: { id: reservation.id }, data: { released: true } });
        return;
      }

      await prisma.$transaction(async (tx) => {
        for (const item of reservation.order.items) {
          if (item.variantId) {
            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { reservedStock: { decrement: item.quantity } },
            });
          } else {
            await tx.product.update({
              where: { id: item.productId },
              data: { reservedStock: { decrement: item.quantity } },
            });
          }
        }

        await tx.order.update({ where: { id: orderId }, data: { status: 'CANCELED' } });
        await tx.softReservation.update({ where: { id: reservation.id }, data: { released: true } });
      });

      await publishStoreEvent(reservation.order.storeId, 'order.updated', {
        orderId,
        status: 'CANCELED',
        reason: 'RESERVATION_EXPIRED',
      });
    },
    { connection: redis as unknown as { host: string }, concurrency: 3 },
  );
}

/**
 * Periodic sweep for expired unpaid reservations & credit expiry warnings (30d, 7d, 1d).
 */
export function startMaintenanceSweeps() {
  const interval = setInterval(async () => {
    try {
      const now = new Date();
      // 1. Credit expiry 30d / 7d / 1d reminders
      const windows = [
        { days: 30, field: 'reminder30dSent' as const },
        { days: 7, field: 'reminder7dSent' as const },
        { days: 1, field: 'reminder1dSent' as const },
      ];

      for (const w of windows) {
        const cutoff = new Date(now.getTime() + w.days * 24 * 60 * 60 * 1000);
        const expiring = await prisma.creditLedgerEntry.findMany({
          where: {
            remainingCredits: { gt: 0 },
            expiresAt: { gt: now, lte: cutoff },
            [w.field]: false,
          },
          take: 50,
        });

        for (const entry of expiring) {
          await prisma.creditLedgerEntry.update({
            where: { id: entry.id },
            data: { [w.field]: true },
          });
          await prisma.notification.create({
            data: {
              storeId: entry.storeId,
              type: 'CREDIT_EXPIRY',
              title: `${entry.remainingCredits} AI credits expire in ${w.days} day${w.days > 1 ? 's' : ''}`,
              body: 'Use your remaining credits before they expire.',
              dataJson: { entryId: entry.id, daysLeft: w.days },
            },
          });
          await sendStoreAlertEmail({
            storeId: entry.storeId,
            subject: `${entry.remainingCredits} Venddly AI credits expire in ${w.days} day${w.days > 1 ? 's' : ''}`,
            headline: `Your AI credits expire in ${w.days} day${w.days > 1 ? 's' : ''}`,
            body: `You have ${entry.remainingCredits} remaining AI credits expiring on ${entry.expiresAt?.toDateString() ?? 'soon'}. Unused credits expire automatically and are non-refundable.`,
            ctaLabel: 'View Credits',
            ctaPath: '/money',
          });
        }
      }

      // 2. 3-day subscription auto-renewal reminder (Legal Pack Part 8)
      const renewalCutoff = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      const renewingSubs = await prisma.subscription.findMany({
        where: {
          autoRenew: true,
          cancelAtPeriodEnd: false,
          status: 'ACTIVE',
          currentPeriodEnd: { gt: now, lte: renewalCutoff },
        },
        take: 50,
      });

      for (const sub of renewingSubs) {
        const dedupeKey = `renewal_notice_sent:${sub.id}:${sub.currentPeriodEnd?.toISOString().slice(0, 10)}`;
        const alreadySent = await redis.set(dedupeKey, '1', 'EX', 5 * 24 * 60 * 60, 'NX');
        if (!alreadySent) continue;

        await prisma.notification.create({
          data: {
            storeId: sub.storeId,
            type: 'SUBSCRIPTION_RENEWAL',
            title: `Your ${sub.tier} plan renews on ${sub.currentPeriodEnd?.toDateString()}`,
            body: 'Manage or cancel auto-renewal any time in Money & Plans.',
            dataJson: { subscriptionId: sub.id, tier: sub.tier },
          },
        });
        await sendStoreAlertEmail({
          storeId: sub.storeId,
          subject: `Reminder: Your Venddly ${sub.tier} plan renews soon`,
          headline: `Upcoming plan renewal`,
          body: `Your Venddly ${sub.tier} subscription is set to auto-renew on ${sub.currentPeriodEnd?.toDateString()}. You can cancel auto-renewal before that date in your Money settings.`,
          ctaLabel: 'Manage Plan',
          ctaPath: '/money',
        });
      }

      // 3. 14-day Pro trial reminders (3d and 1d before end) & auto-downgrade to Free on expiry (#32)
      const trialReminderWindows = [
        { days: 3, label: '3 days' },
        { days: 1, label: '1 day' },
      ];
      for (const w of trialReminderWindows) {
        const cutoff = new Date(now.getTime() + w.days * 24 * 60 * 60 * 1000);
        const minWindow =
          w.days === 3 ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : now;
        const expiringTrials = await prisma.subscription.findMany({
          where: {
            status: 'TRIALING',
            trialEndsAt: { gt: minWindow, lte: cutoff },
          },
          take: 50,
        });

        for (const sub of expiringTrials) {
          const dedupeKey = `trial_reminder_sent:${sub.id}:${w.days}d`;
          const claimed = await redis.set(dedupeKey, '1', 'EX', 4 * 24 * 60 * 60, 'NX');
          if (!claimed) continue;

          await prisma.notification.create({
            data: {
              storeId: sub.storeId,
              type: 'TRIAL_EXPIRING',
              title: `Your Pro trial ends in ${w.label}`,
              body: 'Choose a plan before your trial ends to keep Pro features, or you will move to Free automatically.',
              dataJson: { subscriptionId: sub.id, daysLeft: w.days, trialEndsAt: sub.trialEndsAt?.toISOString() ?? null },
            },
          });
          await sendStoreAlertEmail({
            storeId: sub.storeId,
            subject: `Your Venddly Pro trial ends in ${w.label}`,
            headline: `Your Pro trial ends in ${w.label}`,
            body: `Your 14-day Pro trial ends on ${sub.trialEndsAt?.toDateString() ?? 'soon'}. Choose a plan to keep Pro features, or your store will drop to Free automatically with no charge.`,
            ctaLabel: 'Choose a Plan',
            ctaPath: '/app/plan',
          });
        }
      }

      const expiredTrials = await prisma.subscription.findMany({
        where: {
          status: 'TRIALING',
          trialEndsAt: { lte: now },
        },
        take: 100,
      });

      for (const sub of expiredTrials) {
        const { justExpired } = await expireTrialIfNeeded(sub, now);
        if (!justExpired) continue;

        await sendStoreAlertEmail({
          storeId: sub.storeId,
          subject: 'Your Venddly Pro trial has ended',
          headline: 'Your Pro trial has ended',
          body: 'Your Pro trial has ended. You are on Free now. Choose a plan to keep Pro features.',
          ctaLabel: 'Choose a Plan',
          ctaPath: '/app/plan',
        });
        await publishStoreEvent(sub.storeId, 'billing.alert', {
          type: 'TRIAL_ENDED',
          tier: 'FREE',
        });
      }

      // 4. Daily morning AI briefing for live stores (Africa/Lagos >= 06:00, idempotent per day)
      const lagosHour = Number(
        new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', hour12: false }).format(now),
      );
      if (lagosHour >= 6) {
        const liveStores = await prisma.store.findMany({
          where: { isLive: true },
          select: { id: true },
          take: 100,
        });
        for (const s of liveStores) {
          await generateDailyBriefing(s.id).catch((err) =>
            console.error(`[DailyBriefing] Failed for store ${s.id}:`, err),
          );
        }
      }

      // 5. 30-day synced-contact & closed-account data retention sweep (#37)
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const disconnectedConns = await prisma.whatsAppConnection.findMany({
        where: {
          status: { in: ['DISCONNECTED', 'LOGGED_OUT'] },
          lastDisconnectAt: { lte: thirtyDaysAgo },
        },
        select: { id: true, storeId: true },
        take: 100,
      });

      for (const conn of disconnectedConns) {
        const deleted = await prisma.syncedContact.deleteMany({ where: { storeId: conn.storeId } });
        if (deleted.count > 0) {
          await prisma.whatsAppConnection.update({
            where: { id: conn.id },
            data: { contactSyncDone: false },
          });
        }
      }

      const agedDeletions = await prisma.notification.findMany({
        where: {
          type: 'ACCOUNT_DELETION_REQUESTED',
          createdAt: { lte: thirtyDaysAgo },
        },
        select: { id: true, storeId: true },
        take: 50,
      });

      for (const req of agedDeletions) {
        await prisma.syncedContact.deleteMany({ where: { storeId: req.storeId } });
        await prisma.conversation.deleteMany({ where: { storeId: req.storeId } });
        await prisma.customer.deleteMany({ where: { storeId: req.storeId } });
        await prisma.notification.update({
          where: { id: req.id },
          data: { type: 'ACCOUNT_DELETION_COMPLETED', readAt: now },
        });
      }

      // 6. Proof document expiry sweep & 14d / 1d warnings (#40 A2)
      const proofWarnWindows = [
        { days: 14, label: '14 days' },
        { days: 1, label: '1 day' },
      ];
      for (const w of proofWarnWindows) {
        const cutoff = new Date(now.getTime() + w.days * 24 * 60 * 60 * 1000);
        const minWin = w.days === 14 ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : now;
        const expiringProofs = await prisma.proofDocument.findMany({
          where: { status: 'VERIFIED_FOR_LISTING', expiresAt: { gt: minWin, lte: cutoff } },
          take: 50,
        });
        for (const p of expiringProofs) {
          const dedupeKey = `proof_expiry_warn:${p.id}:${w.days}d`;
          const claimed = await redis.set(dedupeKey, '1', 'EX', 15 * 24 * 60 * 60, 'NX');
          if (!claimed) continue;

          const proofLabel = getProofTypeLabel(p.type);
          await prisma.notification.create({
            data: {
              storeId: p.storeId,
              type: 'PROOF_EXPIRING',
              title: `${proofLabel} expires in ${w.label}`,
              body: `Your ${proofLabel} expires on ${p.expiresAt?.toDateString() ?? 'soon'}. Upload a renewed copy so the AI can keep selling covered products.`,
              dataJson: { proofId: p.id, productId: p.productId, daysLeft: w.days },
            },
          });
          await sendStoreAlertEmail({
            storeId: p.storeId,
            subject: `Action needed: your ${proofLabel} expires in ${w.label}`,
            headline: `${proofLabel} expires in ${w.label}`,
            body: `Your ${proofLabel} expires on ${p.expiresAt?.toDateString() ?? 'soon'}. Upload a renewed document in Catalog so covered products stay sellable.`,
            ctaLabel: 'Open Catalog',
            ctaPath: '/app/catalog',
          });
        }
      }

      const expiredProofs = await prisma.proofDocument.findMany({
        where: { status: 'VERIFIED_FOR_LISTING', expiresAt: { lte: now } },
        take: 100,
      });
      for (const p of expiredProofs) {
        const res = await prisma.proofDocument.updateMany({
          where: { id: p.id, status: 'VERIFIED_FOR_LISTING', expiresAt: { lte: now } },
          data: { status: 'EXPIRED' },
        });
        if (res.count === 0) continue;

        const proofLabel = getProofTypeLabel(p.type);
        await prisma.notification.create({
          data: {
            storeId: p.storeId,
            type: 'PROOF_EXPIRED',
            title: `${proofLabel} expired`,
            body: `Your ${proofLabel} has expired. Covered products are paused from AI sales until you upload a valid renewal.`,
            dataJson: { proofId: p.id, productId: p.productId },
          },
        });
        await sendStoreAlertEmail({
          storeId: p.storeId,
          subject: `Your ${proofLabel} has expired`,
          headline: `${proofLabel} expired`,
          body: `Your ${proofLabel} expired and covered products have been paused from AI sales. Upload a renewed document in Catalog to resume.`,
          ctaLabel: 'Open Catalog',
          ctaPath: '/app/catalog',
        });
      }

      // 7. Uncategorised product grace-period reminders (day 0, day 14, day 25 -> 30d/16d/5d left) (#41)
      const graceEndsAt = new Date(process.env['CATEGORY_GRACE_ENDS_AT'] || CATEGORY_GRACE_PERIOD_ENDS_AT);
      if (graceEndsAt.getTime() > now.getTime()) {
        const daysRemaining = Math.ceil((graceEndsAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
        const milestone = daysRemaining <= 5 ? 'day25' : daysRemaining <= 16 ? 'day14' : 'day0';
        const uncategorizedCounts = await prisma.product.groupBy({
          by: ['storeId'],
          where: { deletedAt: null, isActive: true, categoryId: null },
          _count: { id: true },
        });
        for (const row of uncategorizedCounts) {
          const dedupeKey = `category_grace_notice:${row.storeId}:${milestone}`;
          const claimed = await redis.set(dedupeKey, '1', 'EX', 35 * 24 * 60 * 60, 'NX');
          if (!claimed) continue;

          const count = row._count.id;
          const endDateLabel = graceEndsAt.toDateString();
          await prisma.notification.create({
            data: {
              storeId: row.storeId,
              type: 'CATEGORY_GRACE_REMINDER',
              title: `Choose a category for ${count} product${count > 1 ? 's' : ''}`,
              body: `Choose a category for ${count} product${count > 1 ? 's' : ''}, or your AI stops offering them on ${endDateLabel}.`,
              dataJson: { count, graceEndsAt: graceEndsAt.toISOString(), milestone },
            },
          });
        }
      }
    } catch (err) {
      console.error('[MaintenanceSweep] Error:', err);
    }
  }, 15 * 60 * 1000); // every 15 minutes

  return () => clearInterval(interval);
}
