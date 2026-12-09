import { formatNairaFromKobo, type BillingPlansResponse } from '@venddly/shared';
import { CheckCircle, Wallet } from 'lucide-react';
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
  const big = (t: string, accent = false) => (
    <span style={{ fontFamily: 'var(--font-display)', fontSize: t.length > 10 ? '1.6rem' : '2.5rem', fontWeight: 900, color: accent ? '#818CF8' : 'var(--text)', lineHeight: 1.1 }}>{t}</span>
  );
  if (p.tier === 'ENTERPRISE') return big('Custom');
  if (p.tier === 'PAYG') return big('Pay per use');
  if (p.priceKobo == null) return big('Price coming soon');
  if (p.priceKobo === 0) return big('Free');
  return (
    <span style={{ display: 'flex', alignItems: 'baseline', gap: '0.3rem' }}>
      {big(formatNairaFromKobo(p.priceKobo), p.tier === 'STARTER')}
      <span style={{ fontSize: '0.88rem', color: 'var(--text-3)' }}>/ month</span>
    </span>
  );
}

/** Pricing "/pricing" (no Figma frame). Reads the public GET /billing/plans, the same data as in-app Choose plan. */
export function PricingPage() {
  const { data, isPending, isError, refetch } = usePlans();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
      <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto' }}>
        <div className="badge" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8', margin: '0 auto 1rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Wallet size={13} /> Simple pricing
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, margin: '0 0 0.75rem', letterSpacing: '-0.02em' }}>Pay for the AI, keep all your sales</h1>
        <p style={{ color: 'var(--text-2)', fontSize: '1.1rem', lineHeight: 1.6, margin: 0 }}>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1.5rem', alignItems: 'stretch' }}>
            {data.plans
              .filter((p) => p.tier !== 'ENTERPRISE')
              .map((p) => (
                <div
                  key={p.tier}
                  className="card"
                  style={{
                    padding: '2rem', display: 'flex', flexDirection: 'column',
                    ...(p.tier === 'STARTER' ? { background: 'var(--surface-raised)', border: '2px solid #6366F1', boxShadow: '0 0 32px rgba(99,102,241,0.25)' } : { background: 'var(--surface)' }),
                  }}
                >
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', fontWeight: 700, margin: '0 0 0.75rem' }}>{p.displayName}</h3>
                  <PriceLabel p={p} />
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-2)', margin: '0.5rem 0 1.5rem' }}>{BLURB[p.tier]}</p>
                  <ul style={{ listStyle: 'none', margin: '0 0 2rem', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
                    {planLines(p).map((l) => (
                      <li key={l} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', fontSize: '0.88rem', color: 'var(--text-2)' }}>
                        <CheckCircle size={16} color="#10B981" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
                        {l}
                      </li>
                    ))}
                  </ul>
                  <Link to="/signup" className={p.tier === 'STARTER' ? 'btn-primary' : 'btn-secondary'} style={{ width: '100%', padding: '0.85rem', justifyContent: 'center', textDecoration: 'none' }}>
                    {p.tier === 'FREE' ? 'Start free' : 'Get started'}
                  </Link>
                </div>
              ))}
          </div>

          {data.creditPackages.length > 0 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.35rem' }}>Credit top-ups</h2>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-2)', margin: 0 }}>
                  For Pay as you go, or when a monthly plan runs out. 1 credit is 1 AI conversation. Credits last {data.creditExpiryDays} days.
                </p>
              </div>
              <div className="card table-scroll" style={{ overflow: 'hidden' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Pack</th>
                      <th>Credits</th>
                      <th>Price</th>
                      <th>On Starter or Pro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.creditPackages.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 700 }}>{c.label}</td>
                        <td className="mono">
                          {fmt(c.credits)}
                          {c.bonusCredits > 0 && <span style={{ color: '#818CF8' }}> + {fmt(c.bonusCredits)} bonus</span>}
                        </td>
                        <td className="mono">{packPrice(c.priceKobo)}</td>
                        <td className="mono">{packPrice(c.subscriberPriceKobo)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="card-raised" style={{ padding: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1.25rem', flexWrap: 'wrap', borderLeft: '3px solid #818CF8' }}>
            <div>
              <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800 }}>Enterprise</p>
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.92rem', color: 'var(--text-2)' }}>{BLURB.ENTERPRISE} Custom limits and support.</p>
            </div>
            <Link to="/contact" className="btn-secondary" style={{ textDecoration: 'none' }}>
              Talk to us
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
