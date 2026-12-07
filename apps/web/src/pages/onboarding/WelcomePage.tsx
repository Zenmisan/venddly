import { Link } from 'react-router';
import { Logo } from '../../components/brand/Logo';
import { BenefitsCard } from '../../components/layout/BrandAside';
import { SplitShell } from '../../components/layout/SplitShell';
import { buttonClass } from '../../components/ui/Button';
import { ChatBubble } from '../../components/ui/ChatBubble';
import { stepPath } from '../../features/onboarding/steps';
import { cn } from '../../lib/cn';

/**
 * Figma "Onboarding / Welcome / Default" (node 13:365). Comes before step 1.
 * Desktop: the benefits move to the side panel and a sample chat shows what the AI does.
 */
export function WelcomePage() {
  return (
    <SplitShell aside={<BenefitsCard className="bg-canvas" />}>
      <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-canvas sm:border-x sm:border-line lg:min-h-0 lg:max-w-[560px] lg:border-0 lg:bg-transparent">
        <main className="flex flex-1 flex-col gap-4 px-6 py-12 lg:p-0">
          <div className="lg:hidden">
            <Logo />
          </div>
          <p className="type-caption uppercase text-accent">Merchant setup</p>
          <h1 className="type-display lg:text-[40px] lg:leading-[48px]">Sell on WhatsApp, on autopilot</h1>
          <p className="type-body text-fg-secondary">
            Your AI answers customers, takes orders and collects payment. You step in when it matters.
          </p>
          <BenefitsCard className="lg:hidden" />
          <div aria-hidden className="hidden flex-col gap-2 rounded-lg border border-line bg-surface p-4 lg:flex">
            <ChatBubble sender="buyer">Do you have the black sneakers in size 42?</ChatBubble>
            <ChatBubble sender="ai">Yes, size 42 is in stock at 25,000 naira. Want me to send a payment link?</ChatBubble>
            <ChatBubble sender="buyer">Yes please</ChatBubble>
          </div>
        </main>
        <footer className="sticky bottom-0 flex flex-col gap-1 border-t border-line bg-surface px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:mt-8 lg:flex-row lg:gap-2 lg:border-0 lg:bg-transparent lg:p-0">
          <Link to={stepPath('create-account')} className={cn(buttonClass(), 'w-full lg:w-auto lg:min-w-48')}>
            Create account
          </Link>
          <Link to="/login" className={cn(buttonClass({ variant: 'ghost' }), 'w-full lg:w-auto')}>
            I already have an account
          </Link>
        </footer>
      </div>
    </SplitShell>
  );
}
