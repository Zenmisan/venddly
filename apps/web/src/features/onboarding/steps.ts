import type { OnboardingStepSlug } from '@venddly/shared';

/**
 * Onboarding steps in the order agreed with the founder on 2026-12-07: the Figma prototype
 * order (page "Prototype", frames 13:387 to 13:576), minus "Verify phone": linking WhatsApp
 * already proves the merchant holds the number, so there is no separate code check. Choose plan
 * is not a step: new stores start on the trial and pick a plan later.
 *
 * `corner` is the top-right slot on each design: a Required or Optional badge, a Skip
 * button, or the Review badge on the last step.
 */
export type StepCorner = 'required' | 'optional' | 'skip' | 'review';

export interface OnboardingStep {
  slug: OnboardingStepSlug;
  eyebrow: string;
  corner: StepCorner;
}

export const ONBOARDING_STEPS = [
  { slug: 'create-account', eyebrow: 'Account', corner: 'required' },
  { slug: 'store-profile', eyebrow: 'Store profile', corner: 'required' },
  { slug: 'link-whatsapp', eyebrow: 'WhatsApp connection', corner: 'required' },
  { slug: 'protect-chats', eyebrow: 'Privacy', corner: 'optional' },
  { slug: 'products', eyebrow: 'Catalog', corner: 'skip' },
  { slug: 'ai-personality', eyebrow: 'AI setup', corner: 'skip' },
  { slug: 'payout', eyebrow: 'Payments', corner: 'skip' },
  { slug: 'test-ai', eyebrow: 'AI practice', corner: 'skip' },
  { slug: 'go-live', eyebrow: 'Launch', corner: 'review' },
] as const satisfies readonly OnboardingStep[];

export type StepSlug = (typeof ONBOARDING_STEPS)[number]['slug'];

export const WELCOME_PATH = '/onboarding/welcome';
export const stepPath = (slug: StepSlug) => `/onboarding/${slug}`;

export interface StepContext {
  step: (typeof ONBOARDING_STEPS)[number];
  number: number;
  total: number;
  prevPath: string;
  nextPath: string;
}

export function stepContext(slug: string): StepContext | null {
  const index = ONBOARDING_STEPS.findIndex((s) => s.slug === slug);
  if (index === -1) return null;
  const prev = ONBOARDING_STEPS[index - 1];
  const next = ONBOARDING_STEPS[index + 1];
  return {
    step: ONBOARDING_STEPS[index]!,
    number: index + 1,
    total: ONBOARDING_STEPS.length,
    prevPath: prev ? stepPath(prev.slug) : WELCOME_PATH,
    nextPath: next ? stepPath(next.slug) : '/app',
  };
}
