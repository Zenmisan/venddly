import type { Subscription } from '@prisma/client';
import { prisma } from './client';

export interface ExpireTrialResult {
  subscription: Subscription | null;
  justExpired: boolean;
}

/**
 * Atomically downgrades an expired TRIALING subscription to FREE (status ACTIVE),
 * resets its monthly allowance and headroom, and creates a single in-app notification.
 * Safe to call concurrently from both maintenance sweeps and live request/worker paths.
 */
export async function expireTrialIfNeeded(
  sub: Subscription | null,
  now: Date = new Date(),
): Promise<ExpireTrialResult> {
  if (!sub || sub.status !== 'TRIALING' || !sub.trialEndsAt) {
    return { subscription: sub, justExpired: false };
  }
  if (sub.trialEndsAt.getTime() > now.getTime()) {
    return { subscription: sub, justExpired: false };
  }

  const updated = await prisma.subscription.updateMany({
    where: {
      id: sub.id,
      status: 'TRIALING',
      trialEndsAt: { lte: now },
    },
    data: {
      tier: 'FREE',
      status: 'ACTIVE',
      monthlyAllowanceUsed: 0,
      borrowedHeadroomUsed: 0,
      autoRenew: false,
      cancelAtPeriodEnd: false,
      currentPeriodStart: now,
      currentPeriodEnd: null,
    },
  });

  const fresh = await prisma.subscription.findUnique({ where: { id: sub.id } });

  if (updated.count > 0) {
    await prisma.notification.create({
      data: {
        storeId: sub.storeId,
        type: 'TRIAL_ENDED',
        title: 'Your Pro trial has ended',
        body: 'Your Pro trial has ended. You are on Free now. Choose a plan to keep Pro features.',
        dataJson: {
          subscriptionId: sub.id,
          previousTier: sub.tier,
          newTier: 'FREE',
        },
      },
    });
    return { subscription: fresh, justExpired: true };
  }

  return { subscription: fresh, justExpired: false };
}
