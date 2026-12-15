import { describe, expect, test } from 'bun:test';
import { evaluateProductSellability } from './categories';
import {
  canSwitchToFreeOrPayg,
  demoteStageOnDispute,
  evaluateStoreStageCaps,
  formatNairaFromKobo,
  getNextEligibleStage,
  isTrialExpired,
  isValidMerchantOrderTransition,
  isWhatsAppLid,
  normalizePhoneNumber,
  normalizeWhatsAppLid,
  resolveUsageAllocation,
} from './logic';
import {
  creditTopupSchema,
  subscribePlanSchema,
  updateOrderStatusSchema,
  userIdSchema,
} from './schemas';

describe('formatNairaFromKobo', () => {
  test('formats whole Naira without decimals', () => {
    expect(formatNairaFromKobo(16_500 * 100)).toBe('₦16,500');
    expect(formatNairaFromKobo(0)).toBe('₦0');
  });

  test('formats fractional Kobo with 2 decimals', () => {
    expect(formatNairaFromKobo(25050)).toBe('₦250.50');
  });
});

describe('normalizePhoneNumber and WhatsApp LID separation', () => {
  test('normalizes Nigerian local 080 format to 234', () => {
    expect(normalizePhoneNumber('0803 123 4567')).toBe('2348031234567');
  });

  test('strips + and standard WhatsApp PN JID suffix', () => {
    expect(normalizePhoneNumber('+2348091112222')).toBe('2348091112222');
    expect(normalizePhoneNumber('2348091112222@s.whatsapp.net')).toBe('2348091112222');
  });

  test('rejects @lid JIDs in normalizePhoneNumber and handles them via normalizeWhatsAppLid', () => {
    expect(isWhatsAppLid('219743428550712@lid')).toBe(true);
    expect(() => normalizePhoneNumber('219743428550712@lid')).toThrow();
    expect(normalizeWhatsAppLid('219743428550712@lid')).toBe('219743428550712@lid');
    expect(normalizeWhatsAppLid('2348091112222@s.whatsapp.net')).toBeNull();
  });
});

describe('security-critical schemas & order transitions', () => {
  test('updateOrderStatusSchema blocks PAID, REFUNDED, and DISPUTED', () => {
    expect(updateOrderStatusSchema.safeParse({ status: 'PROCESSING' }).success).toBe(true);
    expect(updateOrderStatusSchema.safeParse({ status: 'PAID' }).success).toBe(false);
    expect(updateOrderStatusSchema.safeParse({ status: 'REFUNDED' }).success).toBe(false);
    expect(updateOrderStatusSchema.safeParse({ status: 'DISPUTED' }).success).toBe(false);
  });

  test('isValidMerchantOrderTransition enforces state machine', () => {
    expect(isValidMerchantOrderTransition('PAID', 'PROCESSING')).toBe(true);
    expect(isValidMerchantOrderTransition('PENDING_PAYMENT', 'DELIVERED')).toBe(false);
    expect(isValidMerchantOrderTransition('DELIVERED', 'CANCELED')).toBe(false);
  });

  test('creditTopupSchema rejects client-supplied price and requires either packageId or credits', () => {
    expect(creditTopupSchema.safeParse({ packageId: 'pack_100', acceptedExpiryAndNoRefund: true }).success).toBe(true);
    expect(creditTopupSchema.safeParse({ credits: 250, acceptedExpiryAndNoRefund: true }).success).toBe(true);
    expect(creditTopupSchema.safeParse({ acceptedExpiryAndNoRefund: true }).success).toBe(false);
    expect(
      creditTopupSchema.safeParse({ packageId: 'pack_100', credits: 100, acceptedExpiryAndNoRefund: true }).success,
    ).toBe(false);
  });

  test('subscribePlanSchema requires acceptedAutoRenewConsent: true when autoRenew is true', () => {
    expect(subscribePlanSchema.safeParse({ tier: 'STARTER', autoRenew: true }).success).toBe(false);
    expect(
      subscribePlanSchema.safeParse({ tier: 'STARTER', autoRenew: true, acceptedAutoRenewConsent: false }).success,
    ).toBe(false);
    expect(
      subscribePlanSchema.safeParse({ tier: 'STARTER', autoRenew: true, acceptedAutoRenewConsent: true }).success,
    ).toBe(true);
    expect(subscribePlanSchema.safeParse({ tier: 'PRO', autoRenew: false }).success).toBe(true);
  });

  test('userIdSchema accepts non-UUID opaque Neon Auth strings', () => {
    expect(userIdSchema.safeParse('usr_neon_abc123XYZ').success).toBe(true);
    expect(userIdSchema.safeParse('').success).toBe(false);
  });
});

describe('3-stage store risk caps', () => {
  test('allows order inside Stage 1 limits', () => {
    const res = evaluateStoreStageCaps({
      stage: 'NEW',
      currentOpenOrdersKobo: 20_000 * 100,
      newOrderTotalKobo: 30_000 * 100,
      maxItemPriceKobo: 30_000 * 100,
    });
    expect(res.allowed).toBe(true);
    expect(res.requiresApproval).toBe(false);
  });

  test('flags single item above Stage 1 cap (₦50,000)', () => {
    const res = evaluateStoreStageCaps({
      stage: 'NEW',
      currentOpenOrdersKobo: 0,
      newOrderTotalKobo: 60_000 * 100,
      maxItemPriceKobo: 60_000 * 100,
    });
    expect(res.allowed).toBe(false);
    expect(res.requiresApproval).toBe(true);
    expect(res.reason).toBe('EXCEEDS_SINGLE_ITEM_CAP');
  });

  test('flags open orders total above Stage 1 cap (₦100,000)', () => {
    const res = evaluateStoreStageCaps({
      stage: 'NEW',
      currentOpenOrdersKobo: 80_000 * 100,
      newOrderTotalKobo: 30_000 * 100,
      maxItemPriceKobo: 30_000 * 100,
    });
    expect(res.allowed).toBe(false);
    expect(res.reason).toBe('EXCEEDS_OPEN_ORDERS_CAP');
  });

  test('promotes NEW -> BUILDING -> TRUSTED and demotes on dispute', () => {
    expect(getNextEligibleStage('NEW', 4, 14)).toBe('NEW');
    expect(getNextEligibleStage('NEW', 5, 14)).toBe('BUILDING');
    expect(getNextEligibleStage('BUILDING', 25, 60)).toBe('TRUSTED');
    expect(demoteStageOnDispute('TRUSTED')).toBe('BUILDING');
    expect(demoteStageOnDispute('BUILDING')).toBe('NEW');
    expect(demoteStageOnDispute('NEW')).toBe('NEW');
  });
});

describe('usage allocation order (plan -> credits -> headroom -> AI off)', () => {
  test('uses plan allowance first on Starter', () => {
    const res = resolveUsageAllocation({
      tier: 'STARTER',
      monthlyAllowanceUsed: 150,
      borrowedHeadroomUsed: 0,
      availableCredits: 50,
    });
    expect(res.source).toBe('PLAN_ALLOWANCE');
    expect(res.allowAiReply).toBe(true);
    expect(res.usagePercent).toBe(50);
  });

  test('uses held credits before headroom when plan allowance is exhausted', () => {
    const res = resolveUsageAllocation({
      tier: 'STARTER',
      monthlyAllowanceUsed: 300,
      borrowedHeadroomUsed: 0,
      availableCredits: 10,
    });
    expect(res.source).toBe('CREDITS');
    expect(res.allowAiReply).toBe(true);
    expect(res.inHeadroom).toBe(false);
  });

  test('uses 7% headroom on Starter when plan and credits are exhausted', () => {
    const res = resolveUsageAllocation({
      tier: 'STARTER',
      monthlyAllowanceUsed: 300,
      borrowedHeadroomUsed: 0,
      availableCredits: 0,
    });
    expect(res.source).toBe('HEADROOM');
    expect(res.allowAiReply).toBe(true);
    expect(res.inHeadroom).toBe(true);
    expect(res.headroomRemaining).toBe(20);
  });

  test('turns AI fully off after headroom is exhausted', () => {
    const res = resolveUsageAllocation({
      tier: 'STARTER',
      monthlyAllowanceUsed: 300,
      borrowedHeadroomUsed: 21,
      availableCredits: 0,
    });
    expect(res.source).toBe('BLOCKED_AI_OFF');
    expect(res.allowAiReply).toBe(false);
  });

  test('PAYG never exposes usage percentage', () => {
    const res = resolveUsageAllocation({
      tier: 'PAYG',
      monthlyAllowanceUsed: 0,
      borrowedHeadroomUsed: 0,
      availableCredits: 42,
      paygMinCreditBalance: 5,
      paygLastTopupCredits: 100,
    });
    expect(res.source).toBe('CREDITS');
    expect(res.usagePercent).toBeNull();
  });
});

describe('canSwitchToFreeOrPayg (active paid plan guard)', () => {
  const now = new Date('2026-12-08T12:00:00Z');
  const future = new Date('2026-12-20T12:00:00Z');
  const past = new Date('2026-12-01T12:00:00Z');

  test('blocks switching to FREE/PAYG during an active Starter or Pro period', () => {
    expect(canSwitchToFreeOrPayg({ tier: 'STARTER', status: 'ACTIVE', currentPeriodEnd: future }, now)).toBe(false);
    expect(canSwitchToFreeOrPayg({ tier: 'PRO', status: 'ACTIVE', currentPeriodEnd: future }, now)).toBe(false);
  });

  test('allows switching once the paid period has ended or from FREE/PAYG', () => {
    expect(canSwitchToFreeOrPayg({ tier: 'STARTER', status: 'ACTIVE', currentPeriodEnd: past }, now)).toBe(true);
    expect(canSwitchToFreeOrPayg({ tier: 'PRO', status: 'CANCELED', currentPeriodEnd: future }, now)).toBe(true);
    expect(canSwitchToFreeOrPayg({ tier: 'FREE', status: 'ACTIVE', currentPeriodEnd: future }, now)).toBe(true);
    expect(canSwitchToFreeOrPayg({ tier: 'PAYG', status: 'ACTIVE', currentPeriodEnd: future }, now)).toBe(true);
    expect(canSwitchToFreeOrPayg(null, now)).toBe(true);
  });
});

describe('isTrialExpired', () => {
  const now = new Date('2026-12-14T12:00:00Z');
  const future = new Date('2026-12-20T12:00:00Z');
  const past = new Date('2026-12-14T11:59:59Z');

  test('returns true only when TRIALING and trialEndsAt <= now', () => {
    expect(isTrialExpired({ status: 'TRIALING', trialEndsAt: past }, now)).toBe(true);
    expect(isTrialExpired({ status: 'TRIALING', trialEndsAt: now }, now)).toBe(true);
    expect(isTrialExpired({ status: 'TRIALING', trialEndsAt: future }, now)).toBe(false);
    expect(isTrialExpired({ status: 'ACTIVE', trialEndsAt: past }, now)).toBe(false);
    expect(isTrialExpired({ status: 'TRIALING', trialEndsAt: null }, now)).toBe(false);
    expect(isTrialExpired(null, now)).toBe(false);
  });
});

describe('evaluateProductSellability (#40 category rules)', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  const future = new Date('2027-06-01T00:00:00Z');
  const past = new Date('2026-12-01T00:00:00Z');

  test('allows legacy uncategorized products during grace period and blocks with NEEDS_CATEGORY after grace ends', () => {
    expect(evaluateProductSellability({ productId: 'p1', categoryId: null, declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: true,
      blockedReason: null,
    });
    expect(
      evaluateProductSellability(
        { productId: 'p1', categoryId: null, declarationAcceptedAt: null, proofs: [] },
        new Date('2027-02-01T00:00:00Z'),
        '2027-01-14T23:59:59Z',
      ),
    ).toEqual({
      sellable: false,
      blockedReason: 'NEEDS_CATEGORY',
    });
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'clothing', declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: true,
      blockedReason: null,
    });
  });

  test('blocks BANNED categories (including alcohol and medicines_otc at launch) and DECLARATION categories until accepted', () => {
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'banned_tobacco', declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: false,
      blockedReason: 'BANNED',
    });
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'alcohol', declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: false,
      blockedReason: 'BANNED',
    });
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'medicines_otc', declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: false,
      blockedReason: 'BANNED',
    });
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'cooked_food', declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: false,
      blockedReason: 'NEEDS_DECLARATION',
    });
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'cooked_food', declarationAcceptedAt: now, proofs: [] }, now)).toEqual({
      sellable: true,
      blockedReason: null,
    });
  });

  test('enforces PRODUCT and STORE proof status (AWAITING_REVIEW / VERIFIED_FOR_LISTING), PENDING_LEGAL allowlist, and NCC Class/Major split (#43-#45)', () => {
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'perfume', declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: false,
      blockedReason: 'CATEGORY_NOT_OPEN',
    });
    expect(evaluateProductSellability({ productId: 'p1', categoryId: 'cosmetics', declarationAcceptedAt: null, proofs: [] }, now)).toEqual({
      sellable: false,
      blockedReason: 'NEEDS_PROOF',
    });
    expect(
      evaluateProductSellability(
        { productId: 'p1', categoryId: 'cosmetics', declarationAcceptedAt: null, proofs: [{ productId: 'p1', type: 'NAFDAC_REG', status: 'AWAITING_REVIEW', expiresAt: future }] },
        now,
      ),
    ).toEqual({ sellable: false, blockedReason: 'PROOF_PENDING' });
    expect(
      evaluateProductSellability(
        { productId: 'p1', categoryId: 'cosmetics', declarationAcceptedAt: null, proofs: [{ productId: 'p1', type: 'NAFDAC_REG', status: 'VERIFIED_FOR_LISTING', expiresAt: past }] },
        now,
      ),
    ).toEqual({ sellable: false, blockedReason: 'PROOF_EXPIRED' });
    expect(
      evaluateProductSellability(
        { productId: 'p1', categoryId: 'cosmetics', declarationAcceptedAt: null, proofs: [{ productId: 'p1', type: 'NAFDAC_REG', status: 'VERIFIED_FOR_LISTING', expiresAt: future }] },
        now,
      ),
    ).toEqual({ sellable: true, blockedReason: null });
    // Phones accept either NCC_SI_CLASS_LICENCE or NCC_SI_MAJOR_LICENCE + model type approval + device verification
    expect(
      evaluateProductSellability(
        {
          productId: 'p2',
          categoryId: 'phones',
          declarationAcceptedAt: null,
          proofs: [
            { productId: null, type: 'NCC_SI_CLASS_LICENCE', status: 'VERIFIED_FOR_LISTING', expiresAt: future },
            { productId: 'p2', type: 'NCC_TYPE_APPROVAL', status: 'VERIFIED_FOR_LISTING', expiresAt: null },
          ],
        },
        now,
      ),
    ).toEqual({ sellable: false, blockedReason: 'NEEDS_PROOF' });
    expect(
      evaluateProductSellability(
        {
          productId: 'p2',
          categoryId: 'phones',
          declarationAcceptedAt: null,
          proofs: [
            { productId: null, type: 'NCC_SI_MAJOR_LICENCE', status: 'VERIFIED_FOR_LISTING', expiresAt: future },
            { productId: 'p2', type: 'NCC_TYPE_APPROVAL', status: 'VERIFIED_FOR_LISTING', expiresAt: null },
            { productId: 'p2', type: 'NCC_DEVICE_VERIFICATION', number: '356938035643809', status: 'VERIFIED_FOR_LISTING', expiresAt: null },
          ],
        },
        now,
      ),
    ).toEqual({ sellable: true, blockedReason: null });
    // Newly cleared categories: raw_produce (EHA_PERMIT), livestock (DVS_REG), electronics & toys (DECLARATION)
    expect(
      evaluateProductSellability(
        { productId: 'p3', categoryId: 'raw_produce', declarationAcceptedAt: now, proofs: [{ productId: null, type: 'EHA_PERMIT', status: 'VERIFIED_FOR_LISTING', expiresAt: future }] },
        now,
      ),
    ).toEqual({ sellable: true, blockedReason: null });
    expect(
      evaluateProductSellability(
        { productId: 'p4', categoryId: 'livestock', declarationAcceptedAt: now, proofs: [{ productId: null, type: 'DVS_REG', status: 'VERIFIED_FOR_LISTING', expiresAt: future }] },
        now,
      ),
    ).toEqual({ sellable: true, blockedReason: null });
    expect(
      evaluateProductSellability(
        { productId: 'p5', categoryId: 'electronics', declarationAcceptedAt: now, proofs: [] },
        now,
      ),
    ).toEqual({ sellable: true, blockedReason: null });
  });
});
