import { formatNairaFromKobo, type BillingPlansResponse } from '@venddly/shared';
import { Check } from 'lucide-react';
import { Link } from 'react-router';
import { STATE_ICONS, StateScreen } from '../../components/states/StateScreen';
import { Button, buttonClass } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { usePlans } from '../../features/money/useMoney';
import { cn } from '../../lib/cn';

type Plan = BillingPlansResponse['plans'][number];
const fmt = (n: number) => n.toLocaleString('en-NG');
/** A pack price of 0 means the founder has not set it yet. */
const packPrice = (kobo: number) => (kobo > 0 ? formatNairaFromKobo(kobo) : 'Coming soon');

export const BLURB: Record<string, string> = {
  FREE: 'Try Venddly with small limits.',
  STARTER: 'For a growing store.',
  PRO: 'Higher limits and every feature.',
  PAYG: 'No monthly plan. Buy credits when you need them.',
  ENTERPRISE: 'For large teams and many numbers.',
};

/** Feature lines come only from the plan config, so prices and limits change in one place (packages/payments). */
export function planLines(p: Plan): string[] {
  const lines = [
    p.monthlyConversations ? `${fmt(p.monthlyConversations)} AI conversations a month` : p.tier === 'PAYG' ? '1 credit per AI conversation' : 'Custom conversation limits',
  ];
  if (p.headroomPercent > 0) lines.push(`${p.headroomPercent}% extra allowance before the AI pauses`);
  lines.push(p.maxProducts ? `Up to ${fmt(p.maxProducts)} products` : 'Unlimited products');
  lines.push(p.maxStaffSeats == null ? 'Unlimited team seats' : p.maxStaffSeats > 1 ? `${fmt(p.maxStaffSeats)} team seats` : '1 team seat');
  if (p.maxWhatsAppNumbers == null || p.maxWhatsAppNumbers > 1) lines.push(p.maxWhatsAppNumbers == null ? 'Unlimited WhatsApp numbers' : `${fmt(p.maxWhatsAppNumbers)} WhatsApp numbers`);
  if (p.includesStorefront) lines.push('Storefront link for your bio');
  if (p.includesAdvisor) lines.push('Zinc, your business advisor');
  if (p.includesPrioritySupport) lines.push('Priority support');
  return lines;
}

function PriceLabel({ p }: { p: Plan }) {
  if (p.tier === 'ENTERPRISE') return <span className="type-title">Custom</span>;
  if (p.tier === 'PAYG') return <span className="type-title">Pay per use</span>;
  if (p.priceKobo == null) return <span className="type-title">Price coming soon</span>;
  if (p.priceKobo === 0) return <span className="type-title">Free</span>;
  return (
    <span className="flex items-baseline gap-1">
      <span className="type-title">{formatNairaFromKobo(p.priceKobo)}</span>
      <span className="type-body-sm text-fg-secondary">/ month</span>
    </span>
  );
}

/** Pricing "/pricing" (no Figma frame). Reads the public GET /billing/plans, the same data as in-app Choose plan. */
export function PricingPage() {
  const { data, isPending, isError, refetch } = usePlans();
  return (
    <div className="flex flex-col gap-10 py-6 lg:py-10">
      <div className="flex max-w-2xl flex-col gap-2">
        <p className="type-caption uppercase text-link">Pricing</p>
        <h1 className="type-display lg:text-5xl">Pay for the AI, keep all your sales</h1>
        <p className="type-body text-fg-secondary">
          Your plan pays for the AI conversations. Customer payments go through Paystack straight to your bank, and Venddly never holds your sales money.
        </p>
      </div>
      {isPending ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : isError ? (
        <StateScreen icon={STATE_ICONS.error} title="Prices did not load" body="Check your connection and try again." action={<Button onClick={() => void refetch()}>Try again</Button>} />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {data.plans
              .filter((p) => p.tier !== 'ENTERPRISE')
              .map((p) => (
                <div key={p.tier} className={cn('flex flex-col gap-4 rounded-lg border bg-surface p-5', 'border-line')}>
                  <div className="flex flex-col gap-1">
                    <span className="type-subtitle">{p.displayName}</span>
                    <PriceLabel p={p} />
                    <span className="type-body-sm text-fg-secondary">{BLURB[p.tier]}</span>
                  </div>
                  <ul className="flex flex-1 flex-col gap-2">
                    {planLines(p).map((l) => (
                      <li key={l} className="type-body-sm flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-link" strokeWidth={1.5} aria-hidden />
                        {l}
                      </li>
                    ))}
                  </ul>
                  <Link to="/signup" className={buttonClass({ variant: 'secondary' })}>
                    {p.tier === 'FREE' ? 'Start free' : 'Get started'}
                  </Link>
                </div>
              ))}
          </div>

          {data.creditPackages.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="type-title">Credit top-ups</h2>
                <p className="type-body-sm text-fg-secondary">
                  For Pay as you go, or when a monthly plan runs out. 1 credit is 1 AI conversation. Credits last {data.creditExpiryDays} days.
                </p>
              </div>
              <div className="overflow-x-auto rounded-lg border border-line bg-surface">
                <table className="w-full text-left">
                  <thead className="type-caption text-fg-secondary">
                    <tr className="border-b border-line">
                      <th className="px-4 py-3 font-medium">Pack</th>
                      <th className="px-4 py-3 font-medium">Credits</th>
                      <th className="px-4 py-3 font-medium">Price</th>
                      <th className="px-4 py-3 font-medium">On Starter or Pro</th>
                    </tr>
                  </thead>
                  <tbody className="type-body-sm">
                    {data.creditPackages.map((c) => (
                      <tr key={c.id} className="border-b border-line last:border-0">
                        <td className="px-4 py-3">{c.label}</td>
                        <td className="px-4 py-3">
                          {fmt(c.credits)}
                          {c.bonusCredits > 0 && <span className="text-link"> + {fmt(c.bonusCredits)} bonus</span>}
                        </td>
                        <td className="px-4 py-3">{packPrice(c.priceKobo)}</td>
                        <td className="px-4 py-3">{packPrice(c.subscriberPriceKobo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="flex flex-col items-start gap-3 rounded-lg bg-accent-subtle p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-1">
              <p className="type-subtitle">Enterprise</p>
              <p className="type-body-sm text-fg-secondary">{BLURB.ENTERPRISE} Custom limits and support.</p>
            </div>
            <Link to="/contact" className={buttonClass({ variant: 'secondary' })}>
              Talk to us
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
