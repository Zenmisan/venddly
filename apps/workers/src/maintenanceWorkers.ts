import { Worker } from 'bullmq';
import { prisma } from '@venddly/db';
import { RELEASE_RESERVATION_QUEUE, type ReleaseReservationJob } from './queues';
import { publishStoreEvent, redis } from './redis';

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
        }
      }
    } catch (err) {
      console.error('[MaintenanceSweep] Error:', err);
    }
  }, 15 * 60 * 1000); // every 15 minutes

  return () => clearInterval(interval);
}
