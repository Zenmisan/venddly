import { createHmac } from 'node:crypto';
import { describe, expect, test } from 'bun:test';
import {
  computeSplitTransaction,
  resolveCreditTopupQuote,
  verifyPaystackWebhookSignature,
} from './paystack';

describe('computeSplitTransaction (Native Split + Debt Recovery)', () => {
  test('calculates platform cut and merchant share cleanly without debt', () => {
    const res = computeSplitTransaction({
      orderTotalKobo: 20_000 * 100, // ₦20,000
      platformCutBps: 350, // 3.5%
    });
    expect(res.platformCutKobo).toBe(70_000); // ₦700
    expect(res.debtRecoveryKobo).toBe(0);
    expect(res.totalVenddlyChargeKobo).toBe(70_000);
    expect(res.merchantShareKobo).toBe(1_930_000); // ₦19,300
  });

  test('applies contractual set-off debt recovery capped at 50% of merchant share', () => {
    const res = computeSplitTransaction({
      orderTotalKobo: 20_000 * 100, // ₦20,000
      platformCutBps: 350, // ₦700 cut -> ₦19,300 base merchant share -> max 50% = ₦9,650
      outstandingDebtKobo: 15_000 * 100, // ₦15,000 owed
    });
    expect(res.debtRecoveryKobo).toBe(965_000); // ₦9,650 recovered on this order
    expect(res.totalVenddlyChargeKobo).toBe(70_000 + 965_000);
    expect(res.merchantShareKobo).toBe(2_000_000 - (70_000 + 965_000));
  });
});

describe('resolveCreditTopupQuote (server-authoritative pricing)', () => {
  test('applies subscriber discount for packageId', () => {
    const payg = resolveCreditTopupQuote({ packageId: 'pack_100', isSubscriber: false });
    const sub = resolveCreditTopupQuote({ packageId: 'pack_100', isSubscriber: true });
    expect(payg.amountKobo).toBe(300_000);
    expect(sub.amountKobo).toBe(200_000);
    expect(sub.amountKobo).toBeLessThan(payg.amountKobo);
  });

  test('rejects unknown packageId', () => {
    expect(() => resolveCreditTopupQuote({ packageId: 'hacked_pack', isSubscriber: false })).toThrow();
  });
});

describe('verifyPaystackWebhookSignature', () => {
  test('validates matching HMAC-SHA512 signature and rejects tampered payload', () => {
    const secret = 'sk_test_venddly_secret';
    const raw = JSON.stringify({ event: 'charge.success', data: { reference: 'ref_123' } });
    const sig = createHmac('sha512', secret).update(raw).digest('hex');

    expect(verifyPaystackWebhookSignature(raw, sig, secret)).toBe(true);
    expect(verifyPaystackWebhookSignature(raw + ' ', sig, secret)).toBe(false);
    expect(verifyPaystackWebhookSignature(raw, 'bad_sig', secret)).toBe(false);
  });
});
