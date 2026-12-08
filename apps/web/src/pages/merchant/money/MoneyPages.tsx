import { PLAN_CONFIGS, RISK_STAGE_CONFIGS, formatNairaFromKobo, type SettlementRecordDto } from '@venddly/shared';
import { Copy } from 'lucide-react';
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
 * Money overview (UI/UX plan, no Figma frame): the two money loops side by side and clearly apart.
 * Sales is the customer's money paid by Paystack to the store. Credits is what the store pays Venddly.
 */
function MoneyOverview() {
  const { data } = useMoneyOverview();
  if (!data) return null;
  const { sales, billing } = data;
  const usage = planUsage(billing);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Link to="/app/money/settlements" className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-4 hover:bg-subtle">
        <span className="type-caption uppercase text-fg-secondary">Sales · paid to your bank</span>
        <span className="type-title">{formatNairaFromKobo(sales.weekGrossKobo)}</span>
        <span className="type-body-sm text-fg-secondary">Last 7 days. Payouts: {sales.nextSettlementLabel.toLowerCase()}.</span>
      </Link>
      <Link to="/app/plan" className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-4 hover:bg-subtle">
        <span className="type-caption uppercase text-fg-secondary">AI plan · paid to Venddly</span>
        <span className="type-title">{usage.kind === 'credits' ? `${usage.credits.toLocaleString('en-NG')} credits` : `${usage.percent}% used`}</span>
        <span className="type-body-sm text-fg-secondary">
          {PLAN_CONFIGS[billing.tier].displayName}
          {usage.kind === 'percent' ? ` · ${billing.creditsRemaining.toLocaleString('en-NG')} credits` : ''}. Separate from your sales.
        </span>
      </Link>
    </div>
  );
}

/**
 * Payouts: Figma 31:1725 (phone), 31:2499 (web). Loop B only: customer money paid by Paystack
 * straight to the store's bank account. Plans and credits live under /app/plan.
 */
export function PayoutsPage() {
  const overview = useMoneyOverview();
  const settlements = useSettlements();
  if (overview.isPending) return <Skeleton className="h-48" />;
  const s = overview.data?.sales;
  if (!s) return <p className="type-label">We could not load your payouts. Refresh to try again.</p>;
  const items = settlements.data?.items ?? [];
  const next = items.filter((x) => x.status === 'PENDING').reduce((a, x) => a + x.netSettledKobo, 0);
  const month = new Date().toISOString().slice(0, 7);
  const paidMonth = items.filter((x) => x.status === 'SETTLED' && x.settledAt?.startsWith(month)).reduce((a, x) => a + x.netSettledKobo, 0);
  const stage = RISK_STAGE_CONFIGS[s.riskStage];

  const links: Array<[string, string, string?]> = [
    ['Store level', '/app/money/level', `Stage ${stage.stageNumber} · ${stage.label}`],
    ['Payout bank account', '/app/settings/payout', s.payoutVerified ? maskAccount(s.payoutAccountNumberMasked) : 'Not set up'],
    ...(s.dvaEnabled ? ([['Bank transfer', '/app/money/transfer', 'Your store account number']] as Array<[string, string, string]>) : []),
    ['All payouts', '/app/money/settlements'],
  ];

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-display">Payouts</h1>
        <p className="type-body-sm text-fg-secondary">See what's scheduled, paid, or held.</p>
      </div>
      <MoneyOverview />
      {s.outstandingDebtKobo > 0 && (
        <Link to="/app/money/owed" className="flex items-center gap-3 rounded-lg bg-danger-subtle p-4">
          <span className="flex flex-1 flex-col gap-1">
            <span className="type-subtitle">You owe {formatNairaFromKobo(s.outstandingDebtKobo)}</span>
            <span className="type-body-sm text-fg-secondary">A refund went out after a payout. See how it is recovered.</span>
          </span>
          <ChevronRightIcon className="text-fg-secondary" aria-hidden />
        </Link>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Card className="flex flex-col gap-1">
          <p className="type-caption text-fg-secondary">Next payout</p>
          <p className="type-title">{formatNairaFromKobo(next)}</p>
        </Card>
        <Card className="flex flex-col gap-1">
          <p className="type-caption text-fg-secondary">Paid this month</p>
          <p className="type-title">{formatNairaFromKobo(paidMonth)}</p>
        </Card>
      </div>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <Card className="flex flex-col">
          <div className="flex items-center justify-between pb-2">
            <h2 className="type-subtitle">Recent payouts</h2>
            <span className="type-caption text-fg-secondary">{s.nextSettlementLabel}</span>
          </div>
          {settlements.isPending ? <Skeleton className="h-24" /> : <SettlementRows items={items.slice(0, 4)} />}
        </Card>
        <div className="flex flex-col gap-4">
          {stage.payoutSchedule === 'weekly' && (
            <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
              <p className="type-subtitle">New stores may wait longer</p>
              <p className="type-body-sm text-fg-secondary">At Stage 1, payouts are weekly. They move to the next business day when your store reaches Stage 2.</p>
            </div>
          )}
          <Card className="flex flex-col p-0">
            {links.map(([label, to, hint], i) => (
              <Link key={to} to={to} className={cn('flex items-center gap-2 px-4 py-3', i > 0 && 'border-t border-line')}>
                <span className="flex flex-1 flex-col">
                  <span className="type-label">{label}</span>
                  {hint && <span className="type-caption text-fg-secondary">{hint}</span>}
                </span>
                <ChevronRightIcon className="text-fg-secondary" aria-hidden />
              </Link>
            ))}
          </Card>
          <p className="type-caption text-fg-secondary">Paystack pays your share straight to your bank. Venddly never holds your sales money.</p>
        </div>
      </div>
    </div>
  );
}

/** All payouts (no Figma frame): GET /settlements. */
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
