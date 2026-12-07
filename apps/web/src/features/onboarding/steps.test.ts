import { describe, expect, test } from 'bun:test';
import { ONBOARDING_STEPS as SHARED_STEPS } from '@venddly/shared';
import { ONBOARDING_STEPS, stepContext } from './steps';

describe('onboarding steps (Figma prototype order, agreed 2026-12-07, verify-phone removed)', () => {
  test('nine steps in the agreed order (no phone verification: linking WhatsApp proves the number)', () => {
    expect(ONBOARDING_STEPS.map((s) => s.slug)).toEqual([
      'create-account',
      'store-profile',
      'link-whatsapp',
      'protect-chats',
      'products',
      'ai-personality',
      'payout',
      'test-ai',
      'go-live',
    ]);
  });

  test('slugs are exactly the ones locked in @venddly/shared (Store.onboardingStep is the 1-based index)', () => {
    expect(ONBOARDING_STEPS.map((s) => s.slug)).toEqual([...SHARED_STEPS]);
  });

  test('top-right slot matches the designs', () => {
    expect(ONBOARDING_STEPS.map((s) => s.corner)).toEqual([
      'required',
      'required',
      'required',
      'optional',
      'skip',
      'skip',
      'skip',
      'skip',
      'review',
    ]);
  });

  test('store profile is required: a store cannot be created without a name', () => {
    expect(ONBOARDING_STEPS.find((s) => s.slug === 'store-profile')?.corner).toBe('required');
  });

  test('bank account (payout) can be skipped', () => {
    expect(ONBOARDING_STEPS.find((s) => s.slug === 'payout')?.corner).toBe('skip');
  });

  test('stepContext numbers steps from 1 and links back and forward', () => {
    const first = stepContext('create-account')!;
    expect(first.number).toBe(1);
    expect(first.total).toBe(9);
    expect(first.prevPath).toBe('/onboarding/welcome');
    expect(first.nextPath).toBe('/onboarding/store-profile');

    const last = stepContext('go-live')!;
    expect(last.number).toBe(9);
    expect(last.prevPath).toBe('/onboarding/test-ai');
    expect(last.nextPath).toBe('/app');
  });

  test('unknown or removed steps return null', () => {
    expect(stepContext('choose-plan')).toBeNull();
    expect(stepContext('verify-phone')).toBeNull();
  });
});
