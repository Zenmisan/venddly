import { z } from 'zod';
import { PROOF_TYPES } from './categories';
import {
  CANCELLATION_FEE_CATEGORIES,
  CHAT_MODES,
  CONSENT_DOCUMENT_TYPES,
  MERCHANT_ALLOWED_ORDER_STATUSES,
  ONBOARDING_STEPS,
  PLAN_TIERS,
  STORE_ROLES,
} from './constants';

export const uuidSchema = z.string().uuid();
/** Neon Auth user IDs are opaque text strings (not guaranteed to be UUIDs). */
export const userIdSchema = z.string().min(1).max(128);

export const storeProfileSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only')
    .optional(),
  category: z.string().min(2).max(80).optional(),
  description: z.string().max(1000).optional(),
  aiName: z.string().min(1).max(60).optional(),
  aiTone: z.string().min(2).max(60).default('Friendly'),
  state: z.string().min(2).max(60).optional(),
  timezone: z.string().default('Africa/Lagos'),
  portfolioUrls: z.array(z.string().url()).max(10).default([]),
});

export const greetingAndChatModeSchema = z.object({
  customGreeting: z.string().min(5).max(500),
  chatMode: z.enum(CHAT_MODES).default('SMART_AUTO'),
  manualPauseMinutes: z.number().int().refine((v) => v === -1 || (v >= 5 && v <= 10080), {
    message: 'Pause timer must be -1 (manual) or between 5 and 10080 minutes',
  }),
  awayMessageEnabled: z.boolean().default(false),
  awayMessageText: z.string().max(400).optional(),
  buyerDisclosureText: z.string().max(300).optional(),
});

export const productVariantInputSchema = z.object({
  id: uuidSchema.optional(),
  label: z.string().min(1).max(80), // e.g., "Size 42 / Black" or "24 inches"
  sku: z.string().max(60).optional(),
  priceKobo: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative().default(0),
});

export const cancellationPolicySchema = z.object({
  enabled: z.boolean().default(false),
  category: z.enum(CANCELLATION_FEE_CATEGORIES).optional(),
  depositPercent: z.number().min(0).max(100).optional(),
  feePercent: z.number().min(0).max(100).optional(),
  fixedFeeKobo: z.number().int().nonnegative().optional(),
  freeCancelHoursBefore: z.number().int().nonnegative().optional(),
  noticeText: z.string().max(500).optional(),
});

export const categoryFieldsSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.array(z.string())]),
);

export const createProductSchema = z.object({
  name: z.string().min(1).max(160),
  description: z.string().max(2000).optional(),
  category: z.string().max(80).optional(),
  categoryId: z.string().max(64).nullable().optional(),
  categoryFields: categoryFieldsSchema.optional(),
  acceptDeclaration: z.boolean().optional(),
  priceKobo: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative().default(0),
  isMadeToOrder: z.boolean().default(false),
  isActive: z.boolean().default(true),
  lowStockThreshold: z.number().int().nonnegative().default(3),
  imageUrls: z.array(z.string().url()).max(5).default([]),
  variants: z.array(productVariantInputSchema).default([]),
  cancellationPolicy: cancellationPolicySchema.optional(),
});

export const createProofDocumentSchema = z.object({
  productId: uuidSchema.nullable().optional(),
  type: z.enum(PROOF_TYPES),
  number: z.string().max(120).nullable().optional(),
  fileUrl: z.string().url(),
  issuedAt: z.string().datetime().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const reviewProofDocumentSchema = z.object({
  status: z.enum(['VERIFIED_FOR_LISTING', 'REJECTED']),
  reviewerNote: z.string().max(500).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const adjustStockSchema = z.object({
  delta: z.number().int().min(-10000).max(10000),
  variantId: uuidSchema.optional(),
});

export const deliveryZoneSchema = z.object({
  name: z.string().min(2).max(100),
  feeKobo: z.number().int().nonnegative(),
  estimatedTimeText: z.string().max(80).optional(),
  freeDeliveryThresholdKobo: z.number().int().nonnegative().nullable().optional(),
  pickupAvailable: z.boolean().default(false),
});

export const aiRuleSchema = z.object({
  triggerTopic: z.string().min(2).max(160),
  instruction: z.string().min(4).max(1000),
  sourceMessageId: uuidSchema.optional(),
});

export const ignoreContactsBulkSchema = z.object({
  contacts: z
    .array(
      z.object({
        phoneNumber: z.string().min(6).max(32),
        whatsappLid: z.string().max(64).optional(),
        displayName: z.string().max(120).optional(),
      }),
    )
    .min(1)
    .max(500),
});

export const payoutSetupSchema = z.object({
  businessName: z.string().min(2).max(120),
  bankCode: z.string().min(2).max(20),
  bankName: z.string().min(2).max(100),
  accountNumber: z.string().regex(/^\d{10}$/, 'Nigerian bank account number must be 10 digits'),
  acceptedPaymentsTerms: z.literal(true),
});

export const recordConsentSchema = z.object({
  documentType: z.enum(CONSENT_DOCUMENT_TYPES),
  documentVersion: z.string().min(1).max(20).default('1.0'),
  screenName: z.string().min(1).max(80),
  wordingShown: z.string().min(5).max(1000),
  storeId: uuidSchema.optional(),
});

export const updateMeSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  phoneNumber: z.string().min(7).max(32).optional(),
  marketingOptIn: z.boolean().optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(STORE_ROLES).exclude(['OWNER']),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(MERCHANT_ALLOWED_ORDER_STATUSES),
  riderName: z.string().max(100).optional(),
  riderPhone: z.string().max(32).optional(),
  notifyBuyer: z.boolean().default(true),
});

/**
 * Client sends ONLY a packageId or credit count; server computes authoritative amountKobo.
 */
export const creditTopupSchema = z
  .object({
    packageId: z.string().min(1).max(64).optional(),
    credits: z.number().int().min(10).max(100_000).optional(),
    acceptedExpiryAndNoRefund: z.literal(true),
  })
  .refine((data) => Boolean(data.packageId) !== Boolean(data.credits), {
    message: 'Provide either packageId or credits (not both)',
  });

/**
 * When autoRenew is true, Legal Pack Part 8 requires explicit auto-renew consent tick box.
 */
export const subscribePlanSchema = z.discriminatedUnion('autoRenew', [
  z.object({
    tier: z.enum(PLAN_TIERS).exclude(['FREE', 'PAYG', 'ENTERPRISE']),
    autoRenew: z.literal(true),
    acceptedAutoRenewConsent: z.literal(true),
  }),
  z.object({
    tier: z.enum(PLAN_TIERS).exclude(['ENTERPRISE']),
    autoRenew: z.literal(false),
    acceptedAutoRenewConsent: z.boolean().optional(),
  }),
]);

export const weekdayHoursSchema = z.object({
  closed: z.boolean().default(false),
  open: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM 24-hour format').default('09:00'),
  close: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM 24-hour format').default('18:00'),
});

export const businessHoursSchema = z.object({
  enabled: z.boolean().default(false),
  days: z.object({
    mon: weekdayHoursSchema,
    tue: weekdayHoursSchema,
    wed: weekdayHoursSchema,
    thu: weekdayHoursSchema,
    fri: weekdayHoursSchema,
    sat: weekdayHoursSchema,
    sun: weekdayHoursSchema,
  }),
  offHoursGreeting: z.string().max(400).optional(),
  pauseSameDayDeliveryAfter: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

export const notificationPreferencesSchema = z.object({
  newOrder: z.boolean().default(true),
  handoff: z.boolean().default(true),
  lowStock: z.boolean().default(true),
  whatsappDisconnect: z.boolean().default(true),
  creditExpiry: z.boolean().default(true),
  dispute: z.boolean().default(true),
  channels: z.object({
    push: z.boolean().default(true),
    email: z.boolean().default(true),
    inApp: z.boolean().default(true),
  }).default({ push: true, email: true, inApp: true }),
});

export const aiGuardrailsSchema = z.object({
  maxDiscountPercent: z.number().min(0).max(50).default(0),
  minOrderTotalForDiscountKobo: z.number().int().nonnegative().default(0),
  approveOrdersOverKobo: z.number().int().nonnegative().nullable().default(null),
  escalateOnRefundRequest: z.boolean().default(true),
  escalateOnAngryCustomer: z.boolean().default(true),
  escalateOnCustomQuote: z.boolean().default(true),
  customEscalationKeywords: z.array(z.string().min(1).max(40)).max(20).default([]),
});

export const updateOnboardingStepSchema = z
  .object({
    step: z.number().int().min(1).max(ONBOARDING_STEPS.length).optional(),
    stepSlug: z.enum(ONBOARDING_STEPS).optional(),
  })
  .refine((d) => d.step !== undefined || d.stepSlug !== undefined, {
    message: 'Provide either step (1..9) or stepSlug',
  });

export const resolveBankAccountSchema = z.object({
  bankCode: z.string().min(2).max(20),
  accountNumber: z.string().regex(/^\d{10}$/, 'Nigerian bank account number must be 10 digits'),
});

export type StoreProfileInput = z.infer<typeof storeProfileSchema>;
export type GreetingAndChatModeInput = z.infer<typeof greetingAndChatModeSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type DeliveryZoneInput = z.infer<typeof deliveryZoneSchema>;
export type AiRuleInput = z.infer<typeof aiRuleSchema>;
export type PayoutSetupInput = z.infer<typeof payoutSetupSchema>;
export type RecordConsentInput = z.infer<typeof recordConsentSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type CreditTopupInput = z.infer<typeof creditTopupSchema>;
export type SubscribePlanInput = z.infer<typeof subscribePlanSchema>;
export type BusinessHoursInput = z.infer<typeof businessHoursSchema>;
export type NotificationPreferencesInput = z.infer<typeof notificationPreferencesSchema>;
export type AiGuardrailsInput = z.infer<typeof aiGuardrailsSchema>;
export type UpdateOnboardingStepInput = z.infer<typeof updateOnboardingStepSchema>;
export type ResolveBankAccountInput = z.infer<typeof resolveBankAccountSchema>;
