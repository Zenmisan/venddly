import {
  ALLOWED_MERCHANT_ORDER_TRANSITIONS,
  ONBOARDING_STEPS,
  PLAN_CONFIGS,
  RISK_STAGE_CONFIGS,
  type MerchantAllowedOrderStatus,
  type OnboardingStepSlug,
  type OrderStatus,
  type PlanTier,
  type StoreRiskStage,
} from './constants';

export function onboardingStepToIndex(slug: OnboardingStepSlug): number {
  return ONBOARDING_STEPS.indexOf(slug) + 1;
}

export function onboardingIndexToStep(step: number): OnboardingStepSlug {
  const clamped = Math.min(ONBOARDING_STEPS.length, Math.max(1, Math.floor(step)));
  return ONBOARDING_STEPS[clamped - 1]!;
}

/**
 * Formats an integer Kobo amount as Naira with thousands separators and no decimals
 * for whole Naira amounts (matching Venddly UI/UX Plan rules).
 */
export function formatNairaFromKobo(amountKobo: number): string {
  const naira = amountKobo / 100;
  const isWhole = Number.isInteger(naira);
  return `₦${naira.toLocaleString('en-NG', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  })}`;
}

/**
 * Returns true if the input is a WhatsApp Linked/Local Identity JID (`...@lid`).
 */
export function isWhatsAppLid(jid: string): boolean {
  return jid.trim().toLowerCase().endsWith('@lid');
}

/**
 * Normalizes a WhatsApp `@lid` identifier cleanly (returns null if not a valid LID).
 */
export function normalizeWhatsAppLid(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed.endsWith('@lid')) return null;
  const userPart = trimmed.split('@')[0]?.replace(/\D/g, '') ?? '';
  return userPart ? `${userPart}@lid` : null;
}

/**
 * Normalizes Nigerian and international WhatsApp phone numbers into digits-only E.164 (no '+').
 * Strictly REJECTS `@lid` JIDs (throws Error) so private LIDs are never stored as phone numbers.
 * Examples: "0803 123 4567" -> "2348031234567", "+2348031234567" -> "2348031234567"
 */
export function normalizePhoneNumber(raw: string, defaultCountryCode = '234'): string {
  const trimmed = raw.trim();
  if (isWhatsAppLid(trimmed)) {
    throw new Error(`Cannot normalize WhatsApp LID "${trimmed}" as a phone number; use normalizeWhatsAppLid instead.`);
  }
  const stripped = trimmed.split('@')[0]?.replace(/\D/g, '') ?? '';
  if (!stripped) return '';
  if (stripped.startsWith('0') && stripped.length === 11) {
    return `${defaultCountryCode}${stripped.slice(1)}`;
  }
  return stripped;
}

/**
 * Validates whether a merchant is allowed to transition an order from `current` to `next`.
 */
export function isValidMerchantOrderTransition(
  current: OrderStatus,
  next: MerchantAllowedOrderStatus,
): boolean {
  return ALLOWED_MERCHANT_ORDER_TRANSITIONS[current].includes(next);
}

export interface StageCapCheckInput {
  stage: StoreRiskStage;
  currentOpenOrdersKobo: number;
  newOrderTotalKobo: number;
  maxItemPriceKobo: number;
}

export interface StageCapCheckResult {
  allowed: boolean;
  requiresApproval: boolean;
  reason?: 'EXCEEDS_SINGLE_ITEM_CAP' | 'EXCEEDS_OPEN_ORDERS_CAP';
  limitKobo?: number;
}

/**
 * Evaluates whether a new order stays inside the store's Stage 1/2/3 risk caps.
 */
export function evaluateStoreStageCaps(input: StageCapCheckInput): StageCapCheckResult {
  const config = RISK_STAGE_CONFIGS[input.stage];

  if (config.maxSingleItemKobo !== null && input.maxItemPriceKobo > config.maxSingleItemKobo) {
    return {
      allowed: false,
      requiresApproval: true,
      reason: 'EXCEEDS_SINGLE_ITEM_CAP',
      limitKobo: config.maxSingleItemKobo,
    };
  }

  if (
    config.maxOpenOrdersKobo !== null &&
    input.currentOpenOrdersKobo + input.newOrderTotalKobo > config.maxOpenOrdersKobo
  ) {
    return {
      allowed: false,
      requiresApproval: true,
      reason: 'EXCEEDS_OPEN_ORDERS_CAP',
      limitKobo: config.maxOpenOrdersKobo,
    };
  }

  return { allowed: true, requiresApproval: false };
}

/**
 * Evaluates if a store qualifies for automatic stage promotion.
 */
export function getNextEligibleStage(
  currentStage: StoreRiskStage,
  cleanOrdersCount: number,
  daysSinceFirstSale: number,
): StoreRiskStage {
  if (currentStage === 'NEW') {
    const cfg = RISK_STAGE_CONFIGS.NEW;
    if (
      cfg.minCleanOrdersForNext !== null &&
      cfg.minDaysActiveForNext !== null &&
      cleanOrdersCount >= cfg.minCleanOrdersForNext &&
      daysSinceFirstSale >= cfg.minDaysActiveForNext
    ) {
      return 'BUILDING';
    }
  }
  if (currentStage === 'BUILDING') {
    const cfg = RISK_STAGE_CONFIGS.BUILDING;
    if (
      cfg.minCleanOrdersForNext !== null &&
      cfg.minDaysActiveForNext !== null &&
      cleanOrdersCount >= cfg.minCleanOrdersForNext &&
      daysSinceFirstSale >= cfg.minDaysActiveForNext
    ) {
      return 'TRUSTED';
    }
  }
  return currentStage;
}

/**
 * Demotes a store by 1 stage when a chargeback or dispute occurs.
 */
export function demoteStageOnDispute(currentStage: StoreRiskStage): StoreRiskStage {
  if (currentStage === 'TRUSTED') return 'BUILDING';
  return 'NEW';
}

/**
 * Founder rule (Figma Cancel plan): merchants cannot switch directly to FREE or PAYG
 * while a paid STARTER or PRO subscription period is still active. They must cancel
 * and wait until `currentPeriodEnd` passes.
 */
export function canSwitchToFreeOrPayg(
  sub: { tier: PlanTier; status: string; currentPeriodEnd: Date | string | null } | null,
  now: Date = new Date(),
): boolean {
  if (!sub) return true;
  if (sub.tier !== 'STARTER' && sub.tier !== 'PRO') return true;
  if (sub.status !== 'ACTIVE') return true;
  if (!sub.currentPeriodEnd) return false;
  return new Date(sub.currentPeriodEnd).getTime() <= now.getTime();
}

/**
 * Returns true if a TRIALING subscription has reached or passed its trialEndsAt timestamp.
 */
export function isTrialExpired(
  sub: { status: string; trialEndsAt: Date | string | null } | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!sub || sub.status !== 'TRIALING' || !sub.trialEndsAt) return false;
  return new Date(sub.trialEndsAt).getTime() <= now.getTime();
}

export type UsageDeductionSource = 'PLAN_ALLOWANCE' | 'CREDITS' | 'HEADROOM' | 'BLOCKED_AI_OFF';

export interface UsageAllocationInput {
  tier: PlanTier;
  monthlyAllowanceUsed: number;
  borrowedHeadroomUsed: number;
  availableCredits: number;
  paygMinCreditBalance?: number;
  paygLastTopupCredits?: number;
}

export interface UsageAllocationResult {
  source: UsageDeductionSource;
  allowAiReply: boolean;
  usagePercent: number | null; // null for PAYG (exact credit count rule)
  inHeadroom: boolean;
  headroomRemaining: number;
}

/**
 * Enforces the locked consumption order:
 * 1. Monthly plan allowance -> 2. Held credits (safety net) -> 3. Headroom -> 4. AI fully off.
 */
export function resolveUsageAllocation(input: UsageAllocationInput): UsageAllocationResult {
  const cfg = PLAN_CONFIGS[input.tier];

  if (input.tier === 'ENTERPRISE') {
    return {
      source: 'PLAN_ALLOWANCE',
      allowAiReply: true,
      usagePercent: 0,
      inHeadroom: false,
      headroomRemaining: Number.MAX_SAFE_INTEGER,
    };
  }

  if (input.tier === 'PAYG') {
    const minBalance = input.paygMinCreditBalance ?? 1;
    const headroomCap = Math.floor(((input.paygLastTopupCredits ?? 0) * cfg.headroomPercent) / 100);
    const headroomRemaining = Math.max(0, headroomCap - input.borrowedHeadroomUsed);

    if (input.availableCredits >= minBalance) {
      return {
        source: 'CREDITS',
        allowAiReply: true,
        usagePercent: null, // PAYG never displays a percentage
        inHeadroom: false,
        headroomRemaining,
      };
    }

    if (headroomRemaining > 0) {
      return {
        source: 'HEADROOM',
        allowAiReply: true,
        usagePercent: null,
        inHeadroom: true,
        headroomRemaining: headroomRemaining - 1,
      };
    }

    return {
      source: 'BLOCKED_AI_OFF',
      allowAiReply: false,
      usagePercent: null,
      inHeadroom: false,
      headroomRemaining: 0,
    };
  }

  // Subscription & Free tiers (FREE, STARTER, PRO)
  const allowance = cfg.monthlyConversations ?? 0;
  const headroomCap = Math.floor((allowance * cfg.headroomPercent) / 100);
  const headroomRemaining = Math.max(0, headroomCap - input.borrowedHeadroomUsed);
  const usagePercent = allowance > 0 ? Math.min(100, Math.round((input.monthlyAllowanceUsed / allowance) * 100)) : 100;

  if (input.monthlyAllowanceUsed < allowance) {
    return {
      source: 'PLAN_ALLOWANCE',
      allowAiReply: true,
      usagePercent,
      inHeadroom: false,
      headroomRemaining,
    };
  }

  // Step 2: Held credits act as safety net before borrowing headroom
  if (input.availableCredits > 0) {
    return {
      source: 'CREDITS',
      allowAiReply: true,
      usagePercent: 100,
      inHeadroom: false,
      headroomRemaining,
    };
  }

  // Step 3: Borrowed headroom from next cycle
  if (headroomRemaining > 0) {
    return {
      source: 'HEADROOM',
      allowAiReply: true,
      usagePercent: 100,
      inHeadroom: true,
      headroomRemaining: headroomRemaining - 1,
    };
  }

  // Step 4: AI fully off (no stripped-down AI replies)
  return {
    source: 'BLOCKED_AI_OFF',
    allowAiReply: false,
    usagePercent: 100,
    inHeadroom: false,
    headroomRemaining: 0,
  };
}
