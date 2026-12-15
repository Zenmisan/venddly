import { RISK_STAGE_CONFIGS, type PlanTier, type StoreRiskStage, type SubscriptionStatus } from '@venddly/shared';
import { copy } from '../../copy/en';

/** The billing half of GET /money/overview (Loop A: plans and credits). */
export interface BillingSummary {
  tier: PlanTier;
  status: string;
  usagePercent: number | null;
  creditsRemaining: number;
  inHeadroom: boolean;
  autoRenew: boolean;
  currentPeriodEnd: string | null;
  nextExpiryDate: string | null;
}

/** Pay as you go shows an exact credit count, never a percentage (product rule). */
export function planUsage(b: BillingSummary): { kind: 'percent'; percent: number } | { kind: 'credits'; credits: number } {
  if (b.tier === 'PAYG') return { kind: 'credits', credits: b.creditsRemaining };
  return { kind: 'percent', percent: Math.max(0, Math.round(b.usagePercent ?? 0)) };
}

export const LOW_CREDITS = 200;
const DAY = 86_400_000;

export type BillingAlert = 'over-limit' | 'out-of-credits' | 'low-credits' | 'expiring';

export function billingAlert(b: BillingSummary, now = Date.now()): BillingAlert | null {
  if (b.tier === 'PAYG' && b.creditsRemaining <= 0) return 'out-of-credits';
  if (b.inHeadroom) return 'over-limit';
  if (b.nextExpiryDate && b.creditsRemaining > 0 && Date.parse(b.nextExpiryDate) - now <= 7 * DAY) return 'expiring';
  if (b.tier === 'PAYG' && b.creditsRemaining < LOW_CREDITS) return 'low-credits';
  return null;
}

export const daysUntil = (iso: string, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(iso) - now) / DAY));

const NEXT: Record<StoreRiskStage, StoreRiskStage | null> = { NEW: 'BUILDING', BUILDING: 'TRUSTED', TRUSTED: null };

/** Progress to the next store level: the slower of clean orders and days active (Figma "Store level"). */
export function stageProgress(stage: StoreRiskStage, cleanOrders: number, daysActive: number | null) {
  const cfg = RISK_STAGE_CONFIGS[stage];
  const next = NEXT[stage];
  if (!next || cfg.minCleanOrdersForNext == null || cfg.minDaysActiveForNext == null) return null;
  const parts = [Math.min(1, cleanOrders / cfg.minCleanOrdersForNext)];
  if (daysActive != null) parts.push(Math.min(1, daysActive / cfg.minDaysActiveForNext));
  return { percent: Math.round(Math.min(...parts) * 100), cleanNeeded: cfg.minCleanOrdersForNext, daysNeeded: cfg.minDaysActiveForNext, next };
}

export function maskAccount(n: string | null | undefined): string {
  if (!n) return '';
  return `Account ending ${n.slice(-4)}`;
}

export const shortDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }) : '';

/** Plan chip text. A trial says so, with days left, so it never looks like a paid plan. */
export function planChipLabel(
  p: { planTier: PlanTier; planStatus?: SubscriptionStatus; trialEndsAt?: string | null },
  now = Date.now(),
): string {
  const name = copy.plans[p.planTier];
  if (p.planStatus !== 'TRIALING') return name;
  if (!p.trialEndsAt) return `${name} trial`;
  const left = daysUntil(p.trialEndsAt, now);
  if (left === 0) return `${name} trial ends today`;
  return `${name} trial · ${left} ${left === 1 ? 'day' : 'days'} left`;
}
