import type { ComponentType } from 'react';
import { Navigate, Outlet, useParams } from 'react-router';
import { OnboardingDraftProvider } from '../features/onboarding/OnboardingDraft';
import { type StepContext, type StepSlug, stepContext, WELCOME_PATH } from '../features/onboarding/steps';
import { AiPersonalityStep } from '../pages/onboarding/AiPersonalityStep';
import { CreateAccountStep } from '../pages/onboarding/CreateAccountStep';
import { GoLiveStep } from '../pages/onboarding/GoLiveStep';
import { LinkWhatsAppStep } from '../pages/onboarding/LinkWhatsAppStep';
import { PayoutStep } from '../pages/onboarding/PayoutStep';
import { ProductsStep } from '../pages/onboarding/ProductsStep';
import { ProtectChatsStep } from '../pages/onboarding/ProtectChatsStep';
import { StoreProfileStep } from '../pages/onboarding/StoreProfileStep';
import { TestAiStep } from '../pages/onboarding/TestAiStep';

const STEP_SCREENS: Record<StepSlug, ComponentType<{ ctx: StepContext }>> = {
  'create-account': CreateAccountStep,
  'store-profile': StoreProfileStep,
  'link-whatsapp': LinkWhatsAppStep,
  'protect-chats': ProtectChatsStep,
  products: ProductsStep,
  'ai-personality': AiPersonalityStep,
  payout: PayoutStep,
  'test-ai': TestAiStep,
  'go-live': GoLiveStep,
};

/** Holds the onboarding answers for every onboarding route (welcome and the ten steps). */
export function OnboardingLayout() {
  return (
    <OnboardingDraftProvider>
      <Outlet />
    </OnboardingDraftProvider>
  );
}

/** Renders /onboarding/:step. Unknown steps go back to the welcome screen. */
export function OnboardingStepRoute() {
  const { step = '' } = useParams();
  const ctx = stepContext(step);
  if (!ctx) return <Navigate to={WELCOME_PATH} replace />;
  const Screen = STEP_SCREENS[ctx.step.slug];
  // key: a fresh form per step, so local field state never leaks between steps.
  return <Screen key={ctx.step.slug} ctx={ctx} />;
}
