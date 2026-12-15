/**
 * Domain enums, billing rules, 3-stage store risk caps, and operational constants.
 */

export const STORE_ROLES = ['OWNER', 'SALES_REP', 'INVENTORY_MANAGER'] as const;
export type StoreRole = (typeof STORE_ROLES)[number];

export const WHATSAPP_STATUSES = ['DISCONNECTED', 'PAIRING', 'CONNECTED', 'LOGGED_OUT'] as const;
export type WhatsAppStatus = (typeof WHATSAPP_STATUSES)[number];

export const AI_OFF_REASONS = ['CREDITS', 'NOT_LIVE', 'MERCHANT_PAUSED'] as const;
export type AiOffReason = (typeof AI_OFF_REASONS)[number];

/**
 * Locked 9-step onboarding order (founder-approved 2026-12-07).
 * Welcome is a pre-step screen before step 1; new stores start on trial and pick a plan later.
 * `Store.onboardingStep` stores the 1-based index (1..9) matching `ONBOARDING_STEPS[step - 1]`.
 */
export const ONBOARDING_STEPS = [
  'create-account',
  'store-profile',
  'link-whatsapp',
  'protect-chats',
  'products',
  'ai-personality',
  'payout',
  'test-ai',
  'go-live',
] as const;
export type OnboardingStepSlug = (typeof ONBOARDING_STEPS)[number];

export const AI_TONES = ['Friendly', 'Professional', 'Playful', 'Pidgin-friendly'] as const;
export type AiTone = (typeof AI_TONES)[number];

export const WHAT_YOU_SELL_OPTIONS = ['Products', 'Services', 'Made to order'] as const;
export type WhatYouSellOption = (typeof WHAT_YOU_SELL_OPTIONS)[number];

export const PLAN_TIERS = ['FREE', 'STARTER', 'PRO', 'PAYG', 'ENTERPRISE'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const SUBSCRIPTION_STATUSES = ['TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export const STORE_RISK_STAGES = ['NEW', 'BUILDING', 'TRUSTED'] as const;
export type StoreRiskStage = (typeof STORE_RISK_STAGES)[number];

export const CHAT_MODES = ['SMART_AUTO', 'STRICT_BUSINESS', 'DEDICATED_LINE'] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

export const CONVERSATION_STATES = [
  'NEW',
  'AWAITING_INTENT',
  'BUSINESS_ACTIVE',
  'PERSONAL',
  'PAUSED',
  'HANDOFF',
  'OPTED_OUT',
] as const;
export type ConversationState = (typeof CONVERSATION_STATES)[number];

export const ORDER_STATUSES = [
  'PENDING_APPROVAL',
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELED',
  'REFUNDED',
  'DISPUTED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Statuses a merchant is permitted to set manually via the API.
 * PAID, REFUNDED, and DISPUTED are strictly Paystack webhook / system-controlled.
 */
export const MERCHANT_ALLOWED_ORDER_STATUSES = [
  'PROCESSING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELED',
] as const;
export type MerchantAllowedOrderStatus = (typeof MERCHANT_ALLOWED_ORDER_STATUSES)[number];

/**
 * Allowed manual order state transitions enforced server-side.
 */
export const ALLOWED_MERCHANT_ORDER_TRANSITIONS: Record<OrderStatus, readonly MerchantAllowedOrderStatus[]> = {
  PENDING_APPROVAL: ['CANCELED'],
  PENDING_PAYMENT: ['CANCELED'],
  PAID: ['PROCESSING', 'CANCELED'],
  PROCESSING: ['OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELED: [],
  REFUNDED: [],
  DISPUTED: [],
};

export const MANUAL_PAUSE_PRESETS_MINUTES = [
  { label: '15 minutes', value: 15 },
  { label: '30 minutes', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
  { label: '6 hours', value: 360 },
  { label: '24 hours', value: 1440 },
  { label: 'Until I manually resume', value: -1 },
] as const;

export const CANCELLATION_FEE_CATEGORIES = [
  'MADE_TO_ORDER',
  'SOURCING',
  'BOOKING',
  'REPAIR',
  'STARTED_DELIVERY',
] as const;
export type CancellationFeeCategory = (typeof CANCELLATION_FEE_CATEGORIES)[number];

export const CONSENT_DOCUMENT_TYPES = [
  'TERMS_OF_SERVICE',
  'PAYMENTS_TERMS',
  'CREDITS_AND_SUBSCRIPTION_TERMS',
  'PRIVACY_POLICY',
  'ACCEPTABLE_USE_POLICY',
  'CONTACT_SYNC_CONSENT',
  'GO_LIVE_ACKNOWLEDGMENT',
  'BANK_ACCOUNT_TERMS',
  'CREDIT_EXPIRY_NOTICE',
  'AUTO_RENEW_CONSENT',
] as const;
export type ConsentDocumentType = (typeof CONSENT_DOCUMENT_TYPES)[number];

/**
 * Current required versions for account-level legal agreements (Legal Pack Part 8).
 * Bumping a version here automatically surfaces it in `GET /api/v1/me -> pendingConsents`.
 */
export const CURRENT_LEGAL_VERSIONS: Partial<Record<ConsentDocumentType, string>> = {
  TERMS_OF_SERVICE: '1.0',
  PAYMENTS_TERMS: '1.0',
  ACCEPTABLE_USE_POLICY: '1.0',
  PRIVACY_POLICY: '1.0',
};

export interface PlanConfig {
  tier: PlanTier;
  displayName: string;
  monthlyConversations: number | null; // null = credit-metered or custom
  maxProducts: number | null;
  maxStaffSeats: number | null;
  maxWhatsAppNumbers: number | null;
  headroomPercent: number; // 0 for FREE, 7 for STARTER, 10 for PRO, 3 for PAYG
  showsPercentageBar: boolean; // false for PAYG (exact credit count only!)
  includesStorefront: boolean;
  includesAdvisor: boolean;
  includesPrioritySupport: boolean;
}

/**
 * Draft template limits from Venddly UI/UX Plan (placeholder numbers tunable before launch).
 */
export const PLAN_CONFIGS: Record<PlanTier, PlanConfig> = {
  FREE: {
    tier: 'FREE',
    displayName: 'Free',
    monthlyConversations: 50,
    maxProducts: 10,
    maxStaffSeats: 1,
    maxWhatsAppNumbers: 1,
    headroomPercent: 0,
    showsPercentageBar: true,
    includesStorefront: false,
    includesAdvisor: false,
    includesPrioritySupport: false,
  },
  STARTER: {
    tier: 'STARTER',
    displayName: 'Starter',
    monthlyConversations: 300,
    maxProducts: 100,
    maxStaffSeats: 1,
    maxWhatsAppNumbers: 1,
    headroomPercent: 7,
    showsPercentageBar: true,
    includesStorefront: true,
    includesAdvisor: true,
    includesPrioritySupport: false,
  },
  PRO: {
    tier: 'PRO',
    displayName: 'Pro',
    monthlyConversations: 1500,
    maxProducts: 1000,
    maxStaffSeats: 5,
    maxWhatsAppNumbers: 1,
    headroomPercent: 10,
    showsPercentageBar: true,
    includesStorefront: true,
    includesAdvisor: true,
    includesPrioritySupport: true,
  },
  PAYG: {
    tier: 'PAYG',
    displayName: 'Pay as you go',
    monthlyConversations: null,
    maxProducts: 100,
    maxStaffSeats: 1,
    maxWhatsAppNumbers: 1,
    headroomPercent: 3,
    showsPercentageBar: false, // PAYG shows exact credit count, never a percentage
    includesStorefront: true,
    includesAdvisor: true,
    includesPrioritySupport: false,
  },
  ENTERPRISE: {
    tier: 'ENTERPRISE',
    displayName: 'Enterprise',
    monthlyConversations: null,
    maxProducts: null,
    maxStaffSeats: null,
    maxWhatsAppNumbers: null,
    headroomPercent: 0,
    showsPercentageBar: true,
    includesStorefront: true,
    includesAdvisor: true,
    includesPrioritySupport: true,
  },
};

export interface RiskStageConfig {
  stage: StoreRiskStage;
  stageNumber: 1 | 2 | 3;
  label: string;
  payoutSchedule: 'weekly' | 'auto';
  maxOpenOrdersKobo: number | null; // null = uncapped
  maxSingleItemKobo: number | null;
  minCleanOrdersForNext: number | null;
  minDaysActiveForNext: number | null;
}

/**
 * 3-stage new-store risk limits (placeholder NGN values stored in Kobo: 1 NGN = 100 Kobo).
 */
export const RISK_STAGE_CONFIGS: Record<StoreRiskStage, RiskStageConfig> = {
  NEW: {
    stage: 'NEW',
    stageNumber: 1,
    label: 'New',
    payoutSchedule: 'weekly',
    maxOpenOrdersKobo: 100_000 * 100, // ₦100,000
    maxSingleItemKobo: 50_000 * 100, // ₦50,000
    minCleanOrdersForNext: 5,
    minDaysActiveForNext: 14,
  },
  BUILDING: {
    stage: 'BUILDING',
    stageNumber: 2,
    label: 'Building',
    payoutSchedule: 'auto',
    maxOpenOrdersKobo: 500_000 * 100, // ₦500,000
    maxSingleItemKobo: 200_000 * 100, // ₦200,000
    minCleanOrdersForNext: 25,
    minDaysActiveForNext: 60,
  },
  TRUSTED: {
    stage: 'TRUSTED',
    stageNumber: 3,
    label: 'Trusted',
    payoutSchedule: 'auto',
    maxOpenOrdersKobo: null,
    maxSingleItemKobo: null,
    minCleanOrdersForNext: null,
    minDaysActiveForNext: null,
  },
};

export const CREDIT_DEFAULTS = {
  defaultExpiryDays: 365,
  expiryReminderDays: [30, 7, 1] as const,
  renewalReminderDays: 3,
  softReservationMinutes: 30,
  trialDays: 14,
  defaultManualPauseMinutes: 120,
} as const;
