import { PLAN_CONFIGS, RISK_STAGE_CONFIGS, formatNairaFromKobo, type SettlementRecordDto } from '@venddly/shared';
import { AlertTriangle, CheckCircle, ChevronRight, Clock, Copy, Landmark, RefreshCw, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ChevronRightIcon } from '../../../components/icons/TabIcons';
import { ScreenFooter, ScreenHeader } from '../../../components/layout/ScreenHeader';
import { Badge } from '../../../components/ui/Badge';
import { Button, buttonClass } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';
import { maskAccount, planUsage, shortDate, stageProgress } from '../../../features/money/moneyModel';
import { usePayoutForm } from '../../../features/money/usePayoutForm';
import { MONEY_ERROR, goToCheckout, useBillingActions, useMoneyOverview, useSettlements } from '../../../features/money/useMoney';
import { Banner } from '../../../components/ui/Banner';
import { useActiveStore } from '../../../state/StoreContext';
import { cn } from '../../../lib/cn';
import { Body, Page } from './PlanSubPages';

const naira = (k: number | null) => (k == null ? 'No limit' : formatNairaFromKobo(k));
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <p className="type-body-sm flex justify-between gap-3 border-t border-line py-2 first:border-0">
    <span className="text-fg-secondary">{k}</span>
    <span className="type-label">{v}</span>
  </p>
);

function settlementBadge(s: SettlementRecordDto) {
  if (s.status === 'SETTLED') return <Badge tone="success">Paid</Badge>;
  if (s.status === 'FAILED') return <Badge tone="danger">Failed</Badge>;
  return <Badge tone="neutral">Scheduled</Badge>;
}

function SettlementRows({ items }: { items: SettlementRecordDto[] }) {
  if (!items.length) return <p className="type-body-sm border-t border-line py-3 text-fg-secondary">No payouts yet. Your first one appears after a customer pays.</p>;
  return (
    <>
      {items.map((s) => (
        <div key={s.id} className="flex items-center gap-3 border-t border-line py-3">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="type-label">
              {formatNairaFromKobo(s.netSettledKobo)} · {s.totalOrdersCount} {s.totalOrdersCount === 1 ? 'order' : 'orders'}
            </span>
            <span className="type-caption text-fg-secondary">
              {s.status === 'SETTLED' ? `Paid out ${shortDate(s.settledAt)}` : s.status === 'FAILED' ? 'Payout failed. We will retry.' : 'Waiting for the next payout'}
              {s.platformFeeKobo ? ` · fee ${formatNairaFromKobo(s.platformFeeKobo)}` : ''}
            </span>
          </span>
          {settlementBadge(s)}
        </div>
      ))}
    </>
  );
}

/**
 * Payouts "/app/money": VendorMind's Wallet.tsx layout on Loop B only: customer money paid by Paystack
 * straight to the store's bank account. Plans and credits live under /app/plan.
 */
export function PayoutsPage() {
  const overview = useMoneyOverview();
  const settlements = useSettlements();
  const header = (
    <div className="page-header animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '2rem' }}>
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>Payouts</h1>
        <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>Customer payments that Paystack sends to your bank. See what is scheduled, paid, or held.</p>
      </div>
      <button className="btn-ghost" onClick={() => void Promise.all([overview.refetch(), settlements.refetch()])} disabled={overview.isFetching}>
        <RefreshCw size={13} style={{ animation: overview.isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
        Refresh
      </button>
    </div>
  );
  if (overview.isPending) {
    return (
      <div>
        {header}
        <div className="dashboard-grid" aria-busy>
          <div className="skeleton" style={{ height: 190, borderRadius: 16 }} />
          <div className="skeleton" style={{ height: 260, borderRadius: 16 }} />
        </div>
      </div>
    );
  }
  const s = overview.data?.sales;
  const billing = overview.data?.billing;
  if (!s || !billing) {
    return (
      <div>
        {header}
        <div className="card empty-state">
          <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.5rem', color: 'var(--text-2)' }}>We could not load your payouts.</p>
          <button className="btn-secondary btn-sm" onClick={() => void overview.refetch()}>Try again</button>
        </div>
      </div>
    );
  }
  const items = settlements.data?.items ?? [];
  const next = items.filter((x) => x.status === 'PENDING').reduce((a, x) => a + x.netSettledKobo, 0);
  const month = new Date().toISOString().slice(0, 7);
  const paidMonth = items.filter((x) => x.status === 'SETTLED' && x.settledAt?.startsWith(month)).reduce((a, x) => a + x.netSettledKobo, 0);
  const stage = RISK_STAGE_CONFIGS[s.riskStage];
  const usage = planUsage(billing);

  const links: Array<[string, string, string?]> = [
    ['Store level', '/app/money/level', `Stage ${stage.stageNumber} · ${stage.label}`],
    ['Payout bank account', '/app/settings/payout', s.payoutVerified ? maskAccount(s.payoutAccountNumberMasked) : 'Not set up'],
    ...(s.dvaEnabled ? ([['Bank transfer', '/app/money/transfer', 'Your store account number']] as Array<[string, string, string]>) : []),
    ['All payouts', '/app/money/settlements'],
  ];
  const statusBadge = (st: string) =>
    st === 'SETTLED' ? (
      <span className="badge" style={{ background: 'rgba(22,163,74,0.08)', color: '#16a34a' }}>Paid</span>
    ) : st === 'FAILED' ? (
      <span className="badge" style={{ background: 'rgba(239,68,68,0.08)', color: '#ef4444' }}>Failed</span>
    ) : (
      <span className="badge" style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6' }}>Scheduled</span>
    );

  return (
    <div>
      {header}
      <div className="dashboard-grid animate-fade-up-1" style={{ alignItems: 'start' }}>
        <div style={{ display: 'grid', gap: '1.5rem', minWidth: 0 }}>
          {/* Balance banner */}
          <div className="pricing-card vd-wallet-banner" style={{ padding: '2.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.86rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Wallet size={16} color="#818CF8" /> Sales paid to your bank · last 7 days
              </span>
              <span className="badge" style={{ background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)' }}>Payouts: {s.nextSettlementLabel}</span>
            </div>
            <p className="display" style={{ fontSize: '3rem', fontWeight: 800, margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>{formatNairaFromKobo(s.weekGrossKobo)}</p>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem', fontSize: '0.76rem', color: 'rgba(255,255,255,0.45)' }}>
              <Clock size={12} style={{ marginTop: 2, flexShrink: 0 }} />
              <span>Paystack pays your share straight to your bank. Venddly never holds your sales money.</span>
            </div>
          </div>

          {s.outstandingDebtKobo > 0 && (
            <Link to="/app/money/owed" className="card" style={{ padding: '1rem 1.25rem', borderLeft: '3px solid #ef4444', display: 'flex', gap: '0.75rem', alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
              <AlertTriangle size={16} color="#ef4444" style={{ flexShrink: 0 }} />
              <span style={{ flex: 1 }}>
                <span style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem' }}>You owe {formatNairaFromKobo(s.outstandingDebtKobo)}</span>
                <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-2)' }}>A refund went out after a payout. See how it is recovered.</span>
              </span>
              <ChevronRight size={15} color="var(--text-3)" />
            </Link>
          )}

          <div className="stat-grid vd-stat-grid-2">
            {[
              { label: 'Next payout', value: formatNairaFromKobo(next), Icon: Clock, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
              { label: 'Paid this month', value: formatNairaFromKobo(paidMonth), Icon: CheckCircle, color: '#16a34a', bg: 'rgba(22,163,74,0.1)' },
            ].map((x) => (
              <div key={x.label} className="stat-card">
                <div className="stat-card-icon" style={{ background: x.bg }}>
                  <x.Icon size={17} color={x.color} />
                </div>
                <div className="stat-card-value mono">{settlements.isPending ? '...' : x.value}</div>
                <div className="stat-card-label">{x.label}</div>
              </div>
            ))}
          </div>

          <div className="card" style={{ padding: '1.5rem', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: 0 }}>Recent payouts</h2>
              <Link to="/app/money/settlements" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand-hover)', textDecoration: 'none' }}>See all</Link>
            </div>
            {settlements.isPending ? (
              <div style={{ display: 'grid', gap: '0.6rem' }}>
                {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 44, borderRadius: 8 }} />)}
              </div>
            ) : items.length === 0 ? (
              <div className="empty-state" style={{ padding: '3rem 1.5rem' }}>
                <div className="empty-state-icon"><Wallet size={20} color="var(--text-3)" /></div>
                <p style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-2)' }}>No payouts yet</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-3)' }}>Your first one appears after a customer pays.</p>
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Payout</th>
                      <th>Orders</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.slice(0, 6).map((x) => (
                      <tr key={x.id}>
                        <td><span className="mono" style={{ fontWeight: 800, color: x.status === 'FAILED' ? '#ef4444' : 'var(--text)' }}>{formatNairaFromKobo(x.netSettledKobo)}</span></td>
                        <td className="mono" style={{ color: 'var(--text-2)' }}>{x.totalOrdersCount}</td>
                        <td className="mono" style={{ color: 'var(--text-3)' }}>{x.platformFeeKobo ? formatNairaFromKobo(x.platformFeeKobo) : '-'}</td>
                        <td>{statusBadge(x.status)}</td>
                        <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-3)' }}>
                          {x.status === 'SETTLED' ? shortDate(x.settledAt) : x.status === 'FAILED' ? 'Will retry' : 'Next payout'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gap: '1.5rem' }}>
          {stage.payoutSchedule === 'weekly' && (
            <div className="card" style={{ padding: '1.25rem', borderLeft: '3px solid #f59e0b' }}>
              <p style={{ margin: 0, fontWeight: 800, fontSize: '0.88rem' }}>New stores may wait longer</p>
              <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: 'var(--text-2)', lineHeight: 1.6 }}>
                At Stage 1, payouts are weekly. They move to the next business day when your store reaches Stage 2.
              </p>
            </div>
          )}
          <div className="card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Landmark size={16} color="var(--brand-hover)" />
              <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>Payout settings</h2>
            </div>
            <div style={{ display: 'grid' }}>
              {links.map(([label, to, hint]) => (
                <Link key={to} to={to} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 0', borderBottom: '1px solid var(--border-subtle)', textDecoration: 'none', color: 'inherit' }}>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700 }}>{label}</span>
                    {hint && <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-3)' }}>{hint}</span>}
                  </span>
                  <ChevronRight size={14} color="var(--text-3)" />
                </Link>
              ))}
            </div>
          </div>
          <Link to="/app/plan" className="card" style={{ padding: '1.25rem', textDecoration: 'none', color: 'inherit', display: 'block' }}>
            <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)' }}>AI plan · paid to Venddly</p>
            <p className="mono" style={{ margin: '0.4rem 0 0', fontSize: '1.15rem', fontWeight: 800 }}>
              {usage.kind === 'credits' ? `${usage.credits.toLocaleString('en-NG')} credits` : `${usage.percent}% used`}
            </p>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.76rem', color: 'var(--text-3)' }}>{PLAN_CONFIGS[billing.tier].displayName}. Separate from your sales.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SettlementsPage() {
  const { data, isPending } = useSettlements();
  return (
    <Page>
      <ScreenHeader back="/app/money" backLabel="Payouts" title="All payouts" subtitle="Every Paystack payout to your bank account." />
      <Body>
        <Card className="flex flex-col">{isPending ? <Skeleton className="h-32" /> : <SettlementRows items={data?.items ?? []} />}</Card>
      </Body>
    </Page>
  );
}

/** Store level: Figma 31:2075 (phone), 31:2950 (web). */
export function StoreLevelPage() {
  const { data, isPending } = useMoneyOverview();
  const s = data?.sales;
  const cfg = s ? RISK_STAGE_CONFIGS[s.riskStage] : null;
  const progress = s ? stageProgress(s.riskStage, s.cleanOrdersCount, s.daysActive) : null;
  const next = progress ? RISK_STAGE_CONFIGS[progress.next] : null;
  const limits = (c: typeof cfg) =>
    c && (
      <>
        <Row k="Payouts" v={c.payoutSchedule === 'weekly' ? 'Weekly' : 'Next business day'} />
        <Row k="Open orders" v={naira(c.maxOpenOrdersKobo)} />
        <Row k="Single item" v={naira(c.maxSingleItemKobo)} />
      </>
    );
  return (
    <Page>
      <ScreenHeader back="/app/money" backLabel="Payouts" title="Store level" subtitle="See your current limits and what unlocks next." />
      <Body>
        {isPending || !s || !cfg ? (
          <Skeleton className="h-48" />
        ) : (
          <>
            <div className="flex flex-col gap-3 lg:grid lg:grid-cols-3 lg:items-start">
              <Card className="flex flex-col">
                <p className="type-subtitle pb-2">
                  Stage {cfg.stageNumber} · {cfg.label}
                </p>
                {limits(cfg)}
              </Card>
              {progress && next ? (
                <>
                  <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
                    <p className="type-body-sm text-fg-secondary">Progress to Stage {next.stageNumber}</p>
                    <p className="type-display">{progress.percent}%</p>
                    <p className="type-body-sm text-fg-secondary">
                      {Math.min(s.cleanOrdersCount, progress.cleanNeeded)} of {progress.cleanNeeded} clean orders · {Math.min(s.daysActive, progress.daysNeeded)} of {progress.daysNeeded} days
                    </p>
                  </div>
                  <Card className="flex flex-col">
                    <p className="type-subtitle pb-2">Stage {next.stageNumber} limits</p>
                    {limits(next)}
                  </Card>
                </>
              ) : (
                <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
                  <p className="type-subtitle">Top level reached</p>
                  <p className="type-body-sm text-fg-secondary">Your store has no order limits and gets the fastest payouts.</p>
                </div>
              )}
            </div>
            <p className="type-caption text-fg-secondary">A clean order has no refund or dispute. A dispute can move you back one stage. Orders above your limit wait for your approval.</p>
          </>
        )}
      </Body>
    </Page>
  );
}

/** Money owed: Figma 31:1937 (phone), 31:3057 (web). Recovery order per the Payments Terms. */
export function MoneyOwedPage() {
  const { data, isPending } = useMoneyOverview();
  const { payDebt } = useBillingActions();
  const [error, setError] = useState<string>();
  const [started, setStarted] = useState(false);
  const owed = data?.sales.outstandingDebtKobo ?? 0;
  const pay = async () => {
    setError(undefined);
    try {
      const r = await payDebt.mutateAsync();
      if (!goToCheckout(r.authorizationUrl)) setStarted(true);
    } catch {
      setError(MONEY_ERROR);
    }
  };
  return (
    <Page>
      <ScreenHeader back="/app/money" backLabel="Billing" title="Money owed" />
      <Body>
        {isPending ? (
          <Skeleton className="h-40" />
        ) : owed <= 0 ? (
          <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4">
            <p className="type-subtitle">You owe nothing</p>
            <p className="type-body-sm text-fg-secondary">If a refund goes out after a payout, the amount shows here.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
              <p className="type-caption uppercase text-warning">Action needed</p>
              <p className="type-body-sm text-fg-secondary">Amount owed</p>
              <p className="type-display">{formatNairaFromKobo(owed)}</p>
              <p className="type-body-sm text-fg-secondary">A refund went out after the order had paid out.</p>
            </div>
            <div className="flex flex-col gap-3">
              <Card className="flex flex-col">
                <p className="type-subtitle pb-2">Recovery order</p>
                <Row k="1. From your next payouts" v={<Badge tone="neutral">Automatic</Badge>} />
                <Row k="2. From future payouts" v={<Badge tone="neutral">Up to 30%</Badge>} />
                <Row k="3. Pay it yourself" v={<Badge tone="neutral">Optional</Badge>} />
              </Card>
              <Card className="flex flex-col gap-1">
                <p className="type-subtitle">If repayment is overdue</p>
                <p className="type-body-sm text-fg-secondary">If the balance isn't paid within 14 days of this notice, payouts and the AI may be paused. You can ask for a review.</p>
              </Card>
            </div>
          </div>
        )}
        {error && <Banner tone="danger" title={error} />}
        {started && (
          <p className="type-body-sm rounded-lg bg-success-subtle p-4" role="status">
            Payment started. The balance clears when Paystack confirms it.
          </p>
        )}
      </Body>
      {owed > 0 && (
        <ScreenFooter>
          <Button loading={payDebt.isPending} onClick={() => void pay()} className="w-full lg:w-auto">
            Pay now
          </Button>
          <a href="mailto:support@venddly.com?subject=Review%20money%20owed" className={cn(buttonClass({ variant: 'ghost' }), 'w-full lg:w-auto')}>
            Ask for a review
          </a>
        </ScreenFooter>
      )}
    </Page>
  );
}

/** Bank transfer (store account number): Figma 31:2011 (phone), 31:2871 (web). */
export function BankTransferPage() {
  const { data, isPending } = useMoneyOverview();
  const { store } = useActiveStore();
  const [copied, setCopied] = useState(false);
  const s = data?.sales;
  return (
    <Page>
      <ScreenHeader back="/app/money" backLabel="Payouts" title="Bank transfer" />
      <Body>
        {isPending || !s ? (
          <Skeleton className="h-40" />
        ) : !s.dvaEnabled || !s.dvaAccountNumber ? (
          <Card className="flex flex-col gap-1">
            <p className="type-subtitle">Not set up yet</p>
            <p className="type-body-sm text-fg-secondary">Your store account number appears here once your payout bank account is verified.</p>
          </Card>
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
              <p className="type-body-sm text-fg-secondary">Store account number</p>
              <p className="flex items-center gap-2">
                <span className="type-display tabular-nums">{s.dvaAccountNumber}</span>
                <button
                  type="button"
                  aria-label="Copy account number"
                  className="flex size-11 items-center justify-center rounded-full hover:bg-surface"
                  onClick={() => {
                    void navigator.clipboard?.writeText(s.dvaAccountNumber!);
                    setCopied(true);
                  }}
                >
                  <Copy className="size-5" strokeWidth={1.5} />
                </button>
              </p>
              <p className="type-body-sm text-fg-secondary">
                Account name: {(s.payoutAccountName ?? store.name).toUpperCase()}. {s.dvaBankName ? `Bank: ${s.dvaBankName}.` : 'Partner bank not yet confirmed.'}
              </p>
              {copied && <p className="type-caption text-link" role="status">Copied</p>}
            </div>
            <Card className="flex flex-col gap-1">
              <p className="type-subtitle">How transfers work</p>
              <p className="type-body-sm text-fg-secondary">Customers pay into your store account. Venddly does not hold the money; its fee and usual refund rules still apply. Transfers are matched to orders by amount and name.</p>
            </Card>
          </div>
        )}
      </Body>
    </Page>
  );
}

/** Payout bank account: Figma 31:4515 (phone), 31:5438 (web). Settings > Payout bank account. */
export function PayoutAccountPage() {
  const { data, isPending } = useMoneyOverview();
  const { store } = useActiveStore();
  const navigate = useNavigate();
  const [changing, setChanging] = useState(false);
  const form = usePayoutForm({ storeId: store.id, businessName: store.name });
  const s = data?.sales;
  const editing = changing || (s && !s.payoutVerified);

  return (
    <Page>
      <ScreenHeader back="/app/settings" backLabel="Store settings" title="Payout bank account" subtitle="Where your share of Paystack payments is sent." />
      <Body>
        {isPending || !s ? (
          <Skeleton className="h-40" />
        ) : editing ? (
          <div className="flex flex-col gap-3 lg:max-w-md">
            {form.fields}
            <Button
              loading={form.busy}
              onClick={async () => {
                if (await form.submit()) {
                  setChanging(false);
                  navigate('/app/settings/payout', { replace: true });
                }
              }}
            >
              Save bank account
            </Button>
            {s.payoutVerified && (
              <Button variant="ghost" onClick={() => setChanging(false)}>
                Keep current account
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
              <Badge tone="success" className="self-start">
                Verified
              </Badge>
              <p className="type-title pt-1">{s.payoutAccountName ?? store.name.toUpperCase()}</p>
              <p className="type-body-sm text-fg-secondary">
                {[s.payoutBankName, maskAccount(s.payoutAccountNumberMasked)].filter(Boolean).join(' · ')}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Card className="flex flex-col gap-1">
                <p className="type-subtitle">Payment provider</p>
                <p className="type-body-sm text-fg-secondary">Customers pay through Paystack. Your share is sent to this account.</p>
              </Card>
              <Button variant="secondary" onClick={() => setChanging(true)}>
                Change account
              </Button>
            </div>
          </div>
        )}
      </Body>
    </Page>
  );
}
