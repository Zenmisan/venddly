import { PLAN_CONFIGS } from '@venddly/shared';
import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRightIcon } from '../../../components/icons/TabIcons';
import { Badge } from '../../../components/ui/Badge';
import { Button, buttonClass } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';
import { useProducts } from '../../../features/catalog/useCatalog';
import { LOW_CREDITS, billingAlert, daysUntil, planUsage, shortDate } from '../../../features/money/moneyModel';
import { useInvoices, useMoneyOverview } from '../../../features/money/useMoney';
import { cn } from '../../../lib/cn';

const fmt = (n: number) => n.toLocaleString('en-NG');
/** Invoices do not say which plan they were for, so subscription rows read "Plan · Nov". */
export const invoiceTitle = (type: string, issuedAt: string) =>
  type === 'CREDIT_TOPUP' ? 'Credits top-up' : `Plan · ${new Date(issuedAt).toLocaleDateString('en-NG', { month: 'short' })}`;

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-4">
      <p className="type-caption text-fg-secondary">{label}</p>
      <p className="type-title">{value}</p>
    </div>
  );
}

function Bar({ percent }: { percent: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-subtle" role="presentation">
      <div className={cn('h-full rounded-full', percent >= 100 ? 'bg-warning' : 'bg-accent')} style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
  );
}

/**
 * Plan and credits: Figma 27:2284 (phone), 27:1626 (web), and its states: Pay as you go (31:1358),
 * Extra allowance in use (31:1294), Credits expiring (31:1496), Out of credits (31:1560).
 * Loop A only: plans and credits. Sales money lives under Payouts.
 */
export function PlanPage() {
  const { data, isPending, isError, refetch } = useMoneyOverview();
  const invoices = useInvoices();
  const products = useProducts('');

  if (isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="type-label">We could not load your plan.</p>
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const b = data.billing;
  const cfg = PLAN_CONFIGS[b.tier];
  const usage = planUsage(b);
  const alert = billingAlert(b);
  const productCount = products.data?.items.length ?? 0;
  const productPercent = cfg.maxProducts ? Math.round((productCount / cfg.maxProducts) * 100) : null;
  const nextCharge = b.cancelAtPeriodEnd || !b.autoRenew ? 'Off' : shortDate(b.currentPeriodEnd) || 'None';

  const alertCard =
    alert === 'over-limit' ? (
      <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
        <p className="type-caption uppercase text-warning">{cfg.displayName}</p>
        <p className="type-body-sm text-fg-secondary">AI conversations used</p>
        <p className="type-display">{usage.kind === 'percent' ? `${usage.percent}%` : ''}</p>
        <p className="type-body-sm text-fg-secondary">You are using extra allowance from your next cycle.</p>
      </div>
    ) : alert === 'expiring' && b.nextExpiryDate ? (
      <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
        <p className="type-caption uppercase text-warning">Expiring</p>
        <p className="type-body-sm text-fg-secondary">Expiring in {daysUntil(b.nextExpiryDate)} days</p>
        <p className="type-display">{fmt(b.creditsRemaining)} credits</p>
        <p className="type-body-sm text-fg-secondary">Use them or top up to keep the AI on.</p>
      </div>
    ) : alert === 'out-of-credits' ? (
      <div className="flex flex-col gap-1 rounded-lg bg-danger-subtle p-4">
        <p className="type-caption uppercase text-danger">AI off</p>
        <p className="type-body-sm text-fg-secondary">Credits left</p>
        <p className="type-display">0</p>
        <p className="type-body-sm text-fg-secondary">Your AI is off. Customers get your away message.</p>
      </div>
    ) : null;

  const alertActions =
    alert === 'over-limit' ? (
      <>
        <Card className="flex flex-col gap-1">
          <p className="type-subtitle">Extra use goes on your next bill</p>
          <p className="type-body-sm text-fg-secondary">Pay on renewal or switch to a bigger plan. If the extra allowance runs out, the AI turns off.</p>
        </Card>
        <Link to="/app/plan/choose" className={cn(buttonClass(), 'w-full lg:w-auto')}>
          View plans
        </Link>
        <Link to="/app/plan/top-up" className={cn(buttonClass({ variant: 'secondary' }), 'w-full lg:w-auto')}>
          Buy credits as a safety net
        </Link>
      </>
    ) : alert === 'expiring' ? (
      <>
        <Link to="/app/plan/top-up" className={cn(buttonClass(), 'w-full lg:w-auto')}>
          Top up now
        </Link>
        <Link to="/app/plan/choose" className={cn(buttonClass({ variant: 'secondary' }), 'w-full lg:w-auto')}>
          Switch to a plan
        </Link>
      </>
    ) : alert === 'out-of-credits' ? (
      <Link to="/app/plan/top-up" className={cn(buttonClass(), 'w-full lg:w-auto')}>
        Top up credits
      </Link>
    ) : null;

  const invoiceList = (
    <Card className="flex flex-col gap-1 lg:p-5">
      <div className="flex items-center justify-between">
        <h2 className="type-title">Invoices</h2>
        <Link to="/app/plan/invoices" className="type-label text-accent">
          See all
        </Link>
      </div>
      {(invoices.data?.items ?? []).length === 0 ? (
        <p className="type-body-sm border-t border-line pt-3 text-fg-secondary">No invoices yet.</p>
      ) : (
        invoices.data!.items.slice(0, 3).map((i) => (
          <Fragment key={i.id}>
            <Link to="/app/plan/invoices" className="flex items-center gap-2 border-t border-line py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-label">{invoiceTitle(i.type, i.issuedAt)}</span>
                <span className="type-body-sm text-fg-secondary lg:hidden">Venddly invoice</span>
              </span>
              <Badge tone={i.status === 'PAID' ? 'success' : 'warning'}>{i.status === 'PAID' ? 'Paid' : 'Due'}</Badge>
              <ChevronRightIcon className="text-fg-secondary lg:hidden" aria-hidden />
            </Link>
          </Fragment>
        ))
      )}
    </Card>
  );

  const links = (
    <Card className="flex flex-col p-0">
      {[
        ['Choose or compare plans', '/app/plan/choose'],
        ['Top up credits', '/app/plan/top-up'],
        ...(b.tier === 'STARTER' || b.tier === 'PRO' ? [['Manage renewal', '/app/plan/renewal']] : []),
        ['Credit history', '/app/plan/credits'],
      ].map(([label, to], i) => (
        <Link key={to} to={to!} className={cn('flex items-center gap-2 px-4 py-3', i > 0 && 'border-t border-line')}>
          <span className="type-label flex-1">{label}</span>
          <ChevronRightIcon className="text-fg-secondary" aria-hidden />
        </Link>
      ))}
    </Card>
  );

  // Pay as you go: exact credits, never a percentage (Figma 31:1358).
  if (b.tier === 'PAYG') {
    return (
      <div className="flex flex-col gap-4 lg:gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="type-display">{alert === 'out-of-credits' ? 'You are out of credits' : 'Pay as you go'}</h1>
          <p className="type-body-sm text-fg-secondary">Buy credits and use them as needed.</p>
        </div>
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="flex flex-col gap-3">
            {alert === 'out-of-credits' || alert === 'expiring' ? (
              alertCard
            ) : (
              <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
                <p className="type-body-sm text-fg-secondary">Credits left</p>
                <p className="type-display">{fmt(b.creditsRemaining)}</p>
                <p className="type-body-sm text-fg-secondary">Credits expire 90 days after top-up.</p>
              </div>
            )}
            {alert !== 'out-of-credits' && (
              <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
                <p className="type-subtitle">Keep at least {LOW_CREDITS} credits</p>
                <p className="type-body-sm text-fg-secondary">Below {LOW_CREDITS}, your account drops to the Free version and the AI stops.</p>
              </div>
            )}
            <p className="type-caption text-fg-secondary">Credits cannot be withdrawn or transferred.</p>
            {alertActions ?? (
              <Link to="/app/plan/top-up" className={cn(buttonClass(), 'w-full lg:w-auto lg:self-start')}>
                Top up credits
              </Link>
            )}
          </div>
          <div className="flex flex-col gap-4">
            {links}
            {invoiceList}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="type-display">
          <span className="lg:hidden">{alert === 'over-limit' ? 'Extra allowance in use' : alert === 'expiring' ? 'Credits expiring' : cfg.displayName}</span>
          <span className="hidden lg:inline">Plan and credits</span>
        </h1>
        <p className="type-body-sm text-fg-secondary">
          <span className="lg:hidden">See your renewal, credits, and plan usage.</span>
          <span className="hidden lg:inline">See your current plan, usage, and billing history.</span>
        </p>
      </div>
      {b.cancelAtPeriodEnd && (
        <p className="type-body-sm rounded-lg bg-subtle p-4">
          Your plan ends on {shortDate(b.currentPeriodEnd)}. After that, your account moves to the Free version.
        </p>
      )}

      {alertCard && <div className="flex flex-col gap-3 lg:max-w-2xl">{alertCard}{alertActions}</div>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <div className="hidden lg:block">
          <Stat label="Plan" value={cfg.displayName} />
        </div>
        <Stat label="Next charge" value={nextCharge} />
        <Stat label="Credits" value={fmt(b.creditsRemaining)} />
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3 lg:p-5">
            <h2 className="type-title">Usage this cycle</h2>
            <div className="flex flex-col gap-2">
              <p className="type-body-sm flex justify-between">
                <span>AI conversations</span>
                <span className="type-label">{usage.kind === 'percent' ? `${usage.percent}%` : ''}</span>
              </p>
              {usage.kind === 'percent' && <Bar percent={usage.percent} />}
              {b.monthlyAllowanceTotal ? (
                <p className="type-caption text-fg-secondary">
                  {fmt(b.monthlyAllowanceUsed)} of {fmt(b.monthlyAllowanceTotal)}. Resets on {shortDate(b.currentPeriodEnd)}.
                </p>
              ) : null}
            </div>
            {productPercent !== null && (
              <div className="flex flex-col gap-2 border-t border-line pt-3">
                <p className="type-body-sm flex justify-between">
                  <span>Products</span>
                  <span className="type-label">{productPercent}%</span>
                </p>
                <Bar percent={productPercent} />
                <p className="type-caption text-fg-secondary">
                  {productCount} of {cfg.maxProducts} products
                </p>
              </div>
            )}
          </Card>
          {links}
        </div>
        {invoiceList}
      </div>
    </div>
  );
}
