import { describe, expect, test } from 'bun:test';
import { billingAlert, maskAccount, planChipLabel, planUsage, stageProgress } from './moneyModel';

const now = Date.parse('2026-12-08T12:00:00Z');
const billing = {
  tier: 'STARTER' as const,
  status: 'ACTIVE',
  usagePercent: 62,
  creditsRemaining: 320,
  inHeadroom: false,
  autoRenew: true,
  currentPeriodEnd: '2026-12-28T00:00:00Z',
  nextExpiryDate: null as string | null,
};

describe('planUsage', () => {
  test('subscription plans show a percentage', () => {
    expect(planUsage(billing)).toEqual({ kind: 'percent', percent: 62 });
  });
  test('pay as you go shows the exact credit count, never a percentage', () => {
    expect(planUsage({ ...billing, tier: 'PAYG', usagePercent: 40, creditsRemaining: 1240 })).toEqual({ kind: 'credits', credits: 1240 });
  });
});

describe('billingAlert', () => {
  test('nothing to flag', () => {
    expect(billingAlert(billing, now)).toBeNull();
  });
  test('over plan limit (Figma "Extra allowance in use")', () => {
    expect(billingAlert({ ...billing, usagePercent: 104, inHeadroom: true }, now)).toBe('over-limit');
  });
  test('out of credits on pay as you go', () => {
    expect(billingAlert({ ...billing, tier: 'PAYG', creditsRemaining: 0 }, now)).toBe('out-of-credits');
  });
  test('low credits on pay as you go below 200', () => {
    expect(billingAlert({ ...billing, tier: 'PAYG', creditsRemaining: 150 }, now)).toBe('low-credits');
  });
  test('credits expiring within 7 days', () => {
    expect(billingAlert({ ...billing, nextExpiryDate: '2026-12-14T00:00:00Z' }, now)).toBe('expiring');
    expect(billingAlert({ ...billing, nextExpiryDate: '2026-12-30T00:00:00Z' }, now)).toBeNull();
  });
});

describe('stageProgress', () => {
  test('progress is the slower of clean orders and days (Figma: 2 of 5, 8 of 14 = 40%)', () => {
    expect(stageProgress('NEW', 2, 8)).toEqual({ percent: 40, cleanNeeded: 5, daysNeeded: 14, next: 'BUILDING' });
  });
  test('unknown days count only clean orders', () => {
    expect(stageProgress('NEW', 4, null)?.percent).toBe(80);
  });
  test('top stage has no next', () => {
    expect(stageProgress('TRUSTED', 50, 200)).toBeNull();
  });
});

test('maskAccount keeps the last 4 digits', () => {
  expect(maskAccount('0123456789')).toBe('Account ending 6789');
  expect(maskAccount('******6789')).toBe('Account ending 6789');
  expect(maskAccount(null)).toBe('');
});

describe('planChipLabel', () => {
  const now = Date.parse('2026-12-14T09:00:00Z');
  test('paid plans show just the name', () => {
    expect(planChipLabel({ planTier: 'PRO', planStatus: 'ACTIVE' }, now)).toBe('Pro');
    expect(planChipLabel({ planTier: 'STARTER' }, now)).toBe('Starter');
  });
  test('a trial says trial and days left', () => {
    expect(planChipLabel({ planTier: 'PRO', planStatus: 'TRIALING', trialEndsAt: '2026-12-23T09:00:00Z' }, now)).toBe('Pro trial · 9 days left');
    expect(planChipLabel({ planTier: 'PRO', planStatus: 'TRIALING', trialEndsAt: '2026-12-15T08:00:00Z' }, now)).toBe('Pro trial · 1 day left');
    expect(planChipLabel({ planTier: 'PRO', planStatus: 'TRIALING', trialEndsAt: '2026-12-14T08:00:00Z' }, now)).toBe('Pro trial ends today');
    expect(planChipLabel({ planTier: 'PRO', planStatus: 'TRIALING', trialEndsAt: null }, now)).toBe('Pro trial');
  });
});
