import { formatNairaFromKobo, PLAN_CONFIGS } from '@venddly/shared';
import { AlertTriangle, ChevronRight, Clock, CreditCard, MessageCircle, Package, Plus, RefreshCw, Smartphone, TrendingUp, Users, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useProducts } from '../../../features/catalog/useCatalog';
import { LOW_CREDITS, billingAlert, daysUntil, planUsage, shortDate, planChipLabel } from '../../../features/money/moneyModel';
import { useInvoices, useMoneyOverview } from '../../../features/money/useMoney';

const fmt = (n: number) => n.toLocaleString('en-NG');
/** Invoices do not say which plan they were for, so subscription rows read "Plan · Nov". */
export const invoiceTitle = (type: string, issuedAt: string) =>
  type === 'CREDIT_TOPUP' ? 'Credits top-up' : `Plan · ${new Date(issuedAt).toLocaleDateString('en-NG', { month: 'short' })}`;

function Bar({ percent }: { percent: number }) {
  return (
    <div style={{ height: 6, borderRadius: 999, background: 'var(--surface-raised)', overflow: 'hidden' }} role="presentation">
      <div style={{ height: '100%', borderRadius: 999, width: `${Math.min(100, percent)}%`, background: percent >= 100 ? '#f59e0b' : 'var(--brand)' }} />
    </div>
  );
}

function Notice({ tone, title, children }: { tone: 'warning' | 'danger' | 'neutral'; title: string; children: ReactNode }) {
  const c = tone === 'danger' ? '#ef4444' : tone === 'warning' ? '#f59e0b' : 'var(--text-3)';
  return (
    <div className="card" style={{ padding: '1rem 1.25rem', borderLeft: `3px solid ${c}`, display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }} role={tone === 'neutral' ? undefined : 'alert'}>
      <AlertTriangle size={16} color={c} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontWeight: 800, fontSize: '0.88rem' }}>{title}</p>
        <div style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-2)', lineHeight: 1.6 }}>{children}</div>
      </div>
    </div>
  );
}

/**
 * Plan and credits "/app/plan": VendorMind's Wallet.tsx (balance banner, history table, top-up card, rates card)
 * on Venddly's Loop A billing (plans and AI credits via Paystack). Sales money lives under Payouts.
 */
export function PlanPage() {
  const { data, isPending, isError, isFetching, refetch } = useMoneyOverview();
  const invoices = useInvoices();
  const products = useProducts('');

  const header = (
    <div className="page-header animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '2rem' }}>
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>Plan and credits</h1>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>Your Venddly plan, AI usage, credits, and billing history. Paid securely with Paystack.</p>
      </div>
      <button className="btn-ghost" onClick={() => void Promise.all([refetch(), invoices.refetch()])} disabled={isFetching}>
        <RefreshCw size={13} style={{ animation: isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
        Refresh
      </button>
    </div>
  );

  if (isPending) {
    return (
      <div>
        {header}
        <div className="dashboard-grid" aria-busy>
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            <div className="skeleton" style={{ height: 190, borderRadius: 16 }} />
            <div className="skeleton" style={{ height: 220, borderRadius: 16 }} />
          </div>
          <div className="skeleton" style={{ height: 300, borderRadius: 16 }} />
        </div>
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div>
        {header}
        <div className="card empty-state">
          <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.5rem', color: 'var(--text-2)' }}>We could not load your plan.</p>
          <button className="btn-secondary btn-sm" onClick={() => void refetch()}>Try again</button>
        </div>
      </div>
    );
  }

  const b = data.billing;
  const cfg = PLAN_CONFIGS[b.tier];
  const usage = planUsage(b);
  const alert = billingAlert(b);
  const payg = b.tier === 'PAYG';
  const productCount = products.data?.items.length ?? 0;
  const productPercent = cfg.maxProducts ? Math.round((productCount / cfg.maxProducts) * 100) : null;
  const trial = b.status === 'TRIALING';
  const renews = trial
    ? b.currentPeriodEnd ? `Trial ends ${shortDate(b.currentPeriodEnd)}, then Free` : 'Free trial'
    : b.cancelAtPeriodEnd || !b.autoRenew ? 'Auto-renew is off' : b.currentPeriodEnd ? `Renews ${shortDate(b.currentPeriodEnd)}` : null;
  const invoiceItems = invoices.data?.items ?? [];

  const includes = [
    { name: 'AI conversations', value: cfg.monthlyConversations ? `${fmt(cfg.monthlyConversations)} / month` : 'From your credits', desc: 'Customer chats your AI handles', Icon: MessageCircle, color: '#3b82f6' },
    { name: 'Products', value: cfg.maxProducts ? fmt(cfg.maxProducts) : 'Unlimited', desc: 'Items the AI can sell', Icon: Package, color: '#8b5cf6' },
    { name: 'Staff seats', value: cfg.maxStaffSeats ? fmt(cfg.maxStaffSeats) : 'Unlimited', desc: 'People who can sign in', Icon: Users, color: '#16a34a' },
    { name: 'WhatsApp numbers', value: cfg.maxWhatsAppNumbers ? fmt(cfg.maxWhatsAppNumbers) : 'Unlimited', desc: 'Business lines connected', Icon: Smartphone, color: '#f59e0b' },
  ];

  return (
    <div>
      {header}

      <div className="dashboard-grid animate-fade-up-1" style={{ alignItems: 'start' }}>
        {/* Left: balance, usage, history */}
        <div style={{ display: 'grid', gap: '1.5rem', minWidth: 0 }}>
          {/* Balance banner */}
          <div className="pricing-card vd-wallet-banner" style={{ padding: '2.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Wallet size={16} color="#818CF8" /> {payg ? 'AI credits left' : `${cfg.displayName} plan · AI conversations used`}
              </span>
              <span className="badge" style={{ background: 'rgba(129,140,248,0.14)', color: '#a5b4fc', border: '1px solid rgba(129,140,248,0.25)' }}>
                {payg ? 'Pay as you go' : planChipLabel({ planTier: b.tier, planStatus: trial ? 'TRIALING' : undefined, trialEndsAt: b.currentPeriodEnd })}
              </span>
            </div>
            <p className="display" style={{ fontSize: '3rem', fontWeight: 800, margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>
              {usage.kind === 'percent' ? (
                <>
                  {usage.percent}% <span style={{ fontSize: '1rem', color: '#818CF8' }}>used</span>
                </>
              ) : (
                <>
                  {fmt(usage.credits)} <span style={{ fontSize: '1rem', color: '#818CF8' }}>credits</span>
                </>
              )}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem', fontSize: '0.76rem', color: 'rgba(255,255,255,0.45)', flexWrap: 'wrap' }}>
              <Clock size={12} style={{ marginTop: 2 }} />
              <span>
                {payg
                  ? 'Credits expire 12 months after top-up. The AI keeps working until your last credit is used.'
                  : [renews, b.creditsRemaining ? `${fmt(b.creditsRemaining)} extra credits saved` : null].filter(Boolean).join(' · ') || 'Your plan is active.'}
              </span>
            </div>
          </div>

          {/* Alerts */}
          {trial && (
            <Notice tone="neutral" title={`You are on a free ${cfg.displayName} trial`}>
              No card needed and nothing is charged.{b.currentPeriodEnd ? ` On ${shortDate(b.currentPeriodEnd)} your store moves to Free.` : ''} Pick a plan before then to keep {cfg.displayName} features.{' '}
              <Link to="/app/plan/choose" style={{ color: 'var(--brand-hover)', fontWeight: 700 }}>View plans</Link>
            </Notice>
          )}
          {b.cancelAtPeriodEnd && (
            <Notice tone="neutral" title="Your plan is ending">
              Your plan ends on {shortDate(b.currentPeriodEnd)}. After that, your account moves to the Free version.
            </Notice>
          )}
          {alert === 'over-limit' && (
            <Notice tone="warning" title="Extra allowance in use">
              You are using extra allowance from your next cycle. Extra use goes on your next bill. If it runs out, the AI turns off.{' '}
              <Link to="/app/plan/choose" style={{ color: 'var(--brand-hover)', fontWeight: 700 }}>View plans</Link>
            </Notice>
          )}
          {alert === 'expiring' && b.nextExpiryDate && (
            <Notice tone="warning" title={`${fmt(b.creditsRemaining)} credits expire in ${daysUntil(b.nextExpiryDate)} days`}>
              Use them or top up to keep the AI on.
            </Notice>
          )}
          {alert === 'out-of-credits' && (
            <Notice tone="danger" title="You are out of credits">
              Your AI is off. Customers get your away message until you top up.
            </Notice>
          )}
          {alert === 'low-credits' && (
            <Notice tone="warning" title="Credits running low">
              You have fewer than {LOW_CREDITS} credits left. Top up soon. When they run out, your account drops to the Free version and the AI stops.
            </Notice>
          )}

          {/* Usage */}
          {!payg && (
            <div className="card" style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 1rem' }}>Usage this cycle</h2>
              <div style={{ display: 'grid', gap: '1.1rem' }}>
                <div style={{ display: 'grid', gap: '0.45rem' }}>
                  <p style={{ margin: 0, display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
                    <span>AI conversations</span>
                    <span className="mono">{usage.kind === 'percent' ? `${usage.percent}%` : ''}</span>
                  </p>
                  {usage.kind === 'percent' && <Bar percent={usage.percent} />}
                  {b.monthlyAllowanceTotal ? (
                    <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-3)' }}>
                      {fmt(b.monthlyAllowanceUsed)} of {fmt(b.monthlyAllowanceTotal)}. Resets on {shortDate(b.currentPeriodEnd)}.
                    </p>
                  ) : null}
                </div>
                {productPercent !== null && (
                  <div style={{ display: 'grid', gap: '0.45rem' }}>
                    <p style={{ margin: 0, display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
                      <span>Products</span>
                      <span className="mono">{productPercent}%</span>
                    </p>
                    <Bar percent={productPercent} />
                    <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-3)' }}>
                      {productCount} of {cfg.maxProducts} products
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Invoices table */}
          <div className="card" style={{ padding: '1.5rem', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>Billing history</h2>
              <Link to="/app/plan/invoices" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand-hover)', textDecoration: 'none' }}>See all</Link>
            </div>
            {invoices.isPending ? (
              <div style={{ padding: '1rem 0', display: 'grid', gap: '0.6rem' }}>
                {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 44, borderRadius: 8 }} />)}
              </div>
            ) : invoiceItems.length === 0 ? (
              <div className="empty-state" style={{ padding: '3rem 1.5rem' }}>
                <div className="empty-state-icon"><CreditCard size={20} color="var(--text-3)" /></div>
                <p style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-2)' }}>No invoices yet</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-3)' }}>Plan payments and credit top-ups will appear here.</p>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceItems.slice(0, 6).map((i) => (
                      <tr key={i.id}>
                        <td style={{ fontWeight: 700 }}>
                          {invoiceTitle(i.type, i.issuedAt)}
                          <span className="mono" style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-3)', fontWeight: 500 }}>{i.invoiceNumber}</span>
                        </td>
                        <td><span className="mono" style={{ fontWeight: 800 }}>{i.totalKobo > 0 ? formatNairaFromKobo(i.totalKobo) : '-'}</span></td>
                        <td>
                          <span className="badge" style={{ background: i.status === 'PAID' ? 'rgba(22,163,74,0.08)' : 'rgba(245,158,11,0.1)', color: i.status === 'PAID' ? '#16a34a' : '#d97706' }}>
                            {i.status === 'PAID' ? 'Paid' : 'Due'}
                          </span>
                        </td>
                        <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-3)' }}>
                          {new Date(i.issuedAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: top up and plan includes */}
        <div style={{ display: 'grid', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
              <Plus size={16} color="var(--brand-hover)" />
              <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>Add AI credits</h2>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-2)', margin: '0 0 1rem', lineHeight: 1.6 }}>
              {payg ? 'Buy a credit pack and use it as needed.' : 'Credits are a safety net for busy months. They are used after your plan allowance.'} Credits cannot be withdrawn or transferred.
            </p>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              <Link to="/app/plan/top-up" className="btn-primary" style={{ padding: '0.75rem', textDecoration: 'none', justifyContent: 'center' }}>
                <CreditCard size={15} />
                Top up with Paystack
              </Link>
              <Link to="/app/plan/choose" className="btn-ghost" style={{ padding: '0.7rem', textDecoration: 'none', justifyContent: 'center' }}>
                {payg ? 'Switch to a plan' : 'Choose or compare plans'}
              </Link>
            </div>
            <div style={{ display: 'grid', marginTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
              {[
                ...(b.tier === 'STARTER' || b.tier === 'PRO' ? [['Manage renewal', '/app/plan/renewal']] : []),
                ['Credit history', '/app/plan/credits'],
                ['All invoices', '/app/plan/invoices'],
              ].map(([label, to]) => (
                <Link key={to} to={to!} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.7rem 0', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-2)', textDecoration: 'none' }}>
                  {label}
                  <ChevronRight size={14} color="var(--text-3)" />
                </Link>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.1rem' }}>
              <TrendingUp size={16} color="var(--brand-hover)" />
              <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>{payg ? 'Pay as you go includes' : `${cfg.displayName} includes`}</h2>
            </div>
            <div style={{ display: 'grid', gap: '0.875rem' }}>
              {includes.map((r) => (
                <div key={r.name} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <r.Icon size={14} color={r.color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)' }}>{r.name}</p>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-3)' }}>{r.desc}</p>
                  </div>
                  <span className="mono" style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-2)', textAlign: 'right' }}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
