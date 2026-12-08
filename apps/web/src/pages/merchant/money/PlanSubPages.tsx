import { PLAN_CONFIGS, type PlanTier } from '@venddly/shared';
import { formatNairaFromKobo } from '@venddly/shared';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ScreenFooter, ScreenHeader } from '../../../components/layout/ScreenHeader';
import { Badge } from '../../../components/ui/Badge';
import { Banner } from '../../../components/ui/Banner';
import { Button, buttonClass } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Skeleton } from '../../../components/ui/Skeleton';
import { CONSENTS } from '../../../legal/consents';
import { recordConsents } from '../../../legal/recordConsents';
import { shortDate } from '../../../features/money/moneyModel';
import { MONEY_ERROR, goToCheckout, useBillingActions, useInvoices, useLedger, useMoneyOverview, usePlans } from '../../../features/money/useMoney';
import { useActiveStore } from '../../../state/StoreContext';
import { cn } from '../../../lib/cn';
import { invoiceTitle } from './PlanPage';

const fmt = (n: number) => n.toLocaleString('en-NG');
const price = (kobo: number | null | undefined) => (kobo == null ? 'Price not yet set' : kobo === 0 ? 'Free' : formatNairaFromKobo(kobo));
export const Page = ({ children }: { children: React.ReactNode }) => <div className="flex w-full flex-1 flex-col pb-4 lg:max-w-4xl lg:pb-0">{children}</div>;
export const Body = ({ children }: { children: React.ReactNode }) => <div className="flex flex-col gap-3 px-4 pt-4 lg:px-0">{children}</div>;
const Loading = () => <Skeleton className="mx-4 h-40 lg:mx-0" />;

const TIER_BLURB: Record<string, string> = {
  FREE: 'Try Venddly with small limits.',
  STARTER: 'Usage limits with extra allowance.',
  PRO: 'Higher limits and all features.',
  PAYG: 'Buy credits and use them as needed.',
};

/** Choose a plan: Figma 31:1230 (phone), 31:2262 Compare plans (web). Auto-renew tick box per Legal Pack Part 8. */
export function ChoosePlanPage() {
  const plans = usePlans();
  const overview = useMoneyOverview();
  const { subscribe } = useBillingActions();
  const { store } = useActiveStore();
  const navigate = useNavigate();
  const [picked, setPicked] = useState<PlanTier | null>(null);
  const [autoRenew, setAutoRenew] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string>();
  const [agreeError, setAgreeError] = useState<string>();
  const current = overview.data?.billing.tier;
  const paid = picked === 'STARTER' || picked === 'PRO';
  // Founder rule (2026-12-08): a paid plan must be cancelled first; pay as you go only after it ends.
  const onPaidPlan = current === 'STARTER' || current === 'PRO';
  const lockedOut = (tier: PlanTier) => onPaidPlan && (tier === 'PAYG' || tier === 'FREE');

  const confirm = async () => {
    if (!picked || picked === 'ENTERPRISE') return;
    setError(undefined);
    if (paid && autoRenew && !agreed) return setAgreeError('Tick the box to agree before you continue.');
    try {
      if (paid && autoRenew) await recordConsents('autoRenew', store.id);
      const r = await subscribe.mutateAsync(paid ? { tier: picked, autoRenew, ...(autoRenew ? { acceptedAutoRenewConsent: true } : {}) } : { tier: picked, autoRenew: false });
      if ('authorizationUrl' in r && goToCheckout(r.authorizationUrl)) return;
      navigate('/app/plan');
    } catch {
      setError(MONEY_ERROR);
    }
  };

  const items = plans.data?.plans ?? [];
  return (
    <Page>
      <ScreenHeader back="/app/plan" backLabel="Billing" title={<><span className="lg:hidden">Choose a plan</span><span className="hidden lg:inline">Compare plans</span></>} subtitle="Compare subscription plans and pay-as-you-go credits." />
      <Body>
        {plans.isPending ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-4">
            {items.map((p) => {
              const isCurrent = p.tier === current;
              const isPicked = p.tier === picked;
              const locked = lockedOut(p.tier);
              return (
                <button
                  key={p.tier}
                  type="button"
                  disabled={isCurrent}
                  aria-pressed={isPicked}
                  onClick={() => {
                    if (locked) return navigate('/app/plan/cancel');
                    setPicked(p.tier);
                    setAgreeError(undefined);
                  }}
                  className={cn(
                    'flex flex-col gap-1 rounded-lg border p-4 text-left lg:min-h-48',
                    isCurrent ? 'border-transparent bg-accent-subtle' : isPicked ? 'border-accent bg-surface ring-2 ring-accent' : 'border-line bg-surface hover:bg-subtle',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="type-subtitle">{p.displayName}</span>
                    {isCurrent && <span className="type-caption text-accent">Current</span>}
                    {locked && <span className="type-caption text-fg-secondary">After your plan ends</span>}
                  </span>
                  <span className="type-body-sm text-fg-secondary">
                    {locked ? 'Cancel your plan first. ' : ''}
                    {TIER_BLURB[p.tier]} {p.tier !== 'FREE' && p.tier !== 'PAYG' ? `${price(p.priceKobo)}.` : ''}
                  </span>
                  <span className="type-caption mt-auto hidden pt-3 text-fg-secondary lg:block">
                    {p.monthlyConversations ? `${fmt(p.monthlyConversations)} AI conversations a month` : 'Credits, 1 per AI conversation'}
                    <br />
                    Up to {fmt(p.maxProducts ?? 0)} products · {p.maxStaffSeats} {p.maxStaffSeats === 1 ? 'seat' : 'seats'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        {picked && (
          <Card className="flex flex-col gap-3">
            <p className="type-subtitle">Switch to {PLAN_CONFIGS[picked].displayName}</p>
            {paid ? (
              <>
                <label className="type-body-sm flex items-center justify-between gap-3">
                  Renew automatically each month
                  <input type="checkbox" className="size-5 accent-[var(--color-accent)]" checked={autoRenew} onChange={(e) => setAutoRenew(e.target.checked)} />
                </label>
                {autoRenew ? (
                  <Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} error={agreeError} label={`${CONSENTS.autoRenew.wording} I can turn this off any time before the renewal date.`} />
                ) : (
                  <p className="type-body-sm text-fg-secondary">You pay once now. The plan ends after one month unless you renew it.</p>
                )}
                <p className="type-caption text-fg-secondary">You pay with Paystack on the next screen.</p>
              </>
            ) : picked === 'PAYG' ? (
              <p className="type-body-sm text-fg-secondary">No monthly charge. Top up credits when you need them. Credits expire 90 days after purchase.</p>
            ) : (
              <p className="type-body-sm text-fg-secondary">Your account moves to the Free limits now.</p>
            )}
            {error && <Banner tone="danger" title={error} />}
            <Button loading={subscribe.isPending} onClick={() => void confirm()} className="lg:self-start">
              {paid ? 'Continue to payment' : `Switch to ${PLAN_CONFIGS[picked].displayName}`}
            </Button>
          </Card>
        )}
        <a href="mailto:sales@venddly.com" className={cn(buttonClass({ variant: 'secondary' }), 'w-full lg:w-auto lg:self-start')}>
          Talk to us about Enterprise
        </a>
      </Body>
    </Page>
  );
}

/** Top up credits: Figma 31:1422 (phone), 31:2341 (web). Expiry tick box per Legal Pack Part 8. */
export function TopUpPage() {
  const plans = usePlans();
  const overview = useMoneyOverview();
  const { topUp } = useBillingActions();
  const { store } = useActiveStore();
  const navigate = useNavigate();
  const [packId, setPackId] = useState<string>();
  const [agreed, setAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState<string>();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<number | null>(null);
  const packs = plans.data?.creditPackages ?? [];
  const pack = packs.find((p) => p.id === (packId ?? packs[1]?.id ?? packs[0]?.id));
  const subscriber = overview.data && ['STARTER', 'PRO'].includes(overview.data.billing.tier);
  const unitPrice = pack ? (subscriber ? pack.subscriberPriceKobo : pack.priceKobo) : null;
  const expiry = plans.data?.creditExpiryDays ?? 90;

  const buy = async () => {
    if (!pack) return;
    setError(undefined);
    if (!agreed) return setAgreeError('Tick the box to agree before you continue.');
    try {
      await recordConsents('topUp', store.id);
      const r = await topUp.mutateAsync(pack.id);
      if (!goToCheckout(r.authorizationUrl)) setDone(r.credits);
    } catch {
      setError(MONEY_ERROR);
    }
  };

  return (
    <Page>
      <ScreenHeader back="/app/plan" backLabel="Top up credits" title="Choose a credit pack" subtitle={overview.data ? `You have ${fmt(overview.data.billing.creditsRemaining)} credits.` : undefined} />
      <Body>
        {plans.isPending ? (
          <Loading />
        ) : done != null ? (
          <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4">
            <p className="type-subtitle">Payment started</p>
            <p className="type-body-sm text-fg-secondary">{fmt(done)} credits are added when Paystack confirms the payment.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <div className="flex flex-col gap-3">
              <Card className="flex flex-col gap-3">
                <p className="type-subtitle">Select a pack</p>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Credit pack">
                  {packs.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={p.id === pack?.id}
                      onClick={() => setPackId(p.id)}
                      className={cn('type-label min-h-11 rounded-full px-4', p.id === pack?.id ? 'bg-accent-subtle text-accent ring-1 ring-accent' : 'bg-subtle')}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </Card>
              {pack && (
                <Card className="flex flex-col">
                  <p className="type-subtitle pb-2">Purchase summary</p>
                  {[
                    ['Credits', fmt(pack.credits + pack.bonusCredits)],
                    ['Price', unitPrice ? formatNairaFromKobo(unitPrice) : 'Not yet set'],
                    ['Expires', `${expiry} days after purchase`],
                  ].map(([k, v]) => (
                    <p key={k} className="type-body-sm flex justify-between border-t border-line py-2">
                      <span className="text-fg-secondary">{k}</span>
                      <span>{v}</span>
                    </p>
                  ))}
                </Card>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
                {!unitPrice && <p className="type-caption uppercase text-warning">Price pending</p>}
                <p className="type-subtitle">Check the expiry before buying</p>
                <p className="type-body-sm text-fg-secondary">Unused credits are lost at expiry. Credits cannot be withdrawn or transferred. Review the final price before paying with Paystack.</p>
              </div>
              <Checkbox checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setAgreeError(undefined); }} error={agreeError} label={`${CONSENTS.topUp.wording} Unused credits are lost after ${expiry} days and are not refunded.`} />
              {error && <Banner tone="danger" title={error} />}
              <Button loading={topUp.isPending} disabled={!pack} onClick={() => void buy()}>
                Pay with Paystack
              </Button>
            </div>
          </div>
        )}
      </Body>
      <ScreenFooter>
        <Link to="/app/plan" className={cn(buttonClass({ variant: 'secondary' }), 'w-full lg:w-auto')}>
          Back to credits
        </Link>
      </ScreenFooter>
    </Page>
  );
}

/** Manage renewal: Figma 31:1459 (phone), 31:2420 (web). Turning auto-renew back on goes through Choose a plan for the consent tick box. */
export function RenewalPage() {
  const { data, isPending } = useMoneyOverview();
  const b = data?.billing;
  const on = b?.autoRenew && !b.cancelAtPeriodEnd;
  return (
    <Page>
      <ScreenHeader back="/app/plan" backLabel="Renewal" title="Manage renewal" />
      <Body>
        {isPending || !b ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <div className={cn('flex flex-col gap-1 rounded-lg p-4', on ? 'bg-accent-subtle' : 'bg-subtle')}>
              <p className={cn('type-caption uppercase', on ? 'text-accent' : 'text-fg-secondary')}>{on ? 'Auto-renew on' : 'Auto-renew off'}</p>
              <p className="type-body-sm text-fg-secondary">{on ? 'Next charge' : 'Plan ends'}</p>
              <p className="type-display">{shortDate(b.currentPeriodEnd) || 'None'}</p>
              <p className="type-body-sm text-fg-secondary">{on ? "We'll remind you 3 days before renewal." : 'After that, your account moves to the Free version.'}</p>
            </div>
            <div className="flex flex-col gap-3">
              <Card className="flex flex-col gap-1">
                <p className="type-subtitle">Payment method</p>
                {b.cardLast4 ? (
                  <p className="type-body-sm flex justify-between gap-3">
                    <span className="text-fg-secondary">Default card</span>
                    <span>
                      {b.cardBrand ?? 'Card'} ending {b.cardLast4}
                    </span>
                  </p>
                ) : (
                  <p className="type-body-sm text-fg-secondary">No card saved yet. Paystack saves it at your first plan payment.</p>
                )}
                <p className="type-caption text-fg-secondary">To change the card, pay your next renewal with the new card on Paystack.</p>
              </Card>
              <Card className="flex flex-col gap-1">
                <p className="type-subtitle">{on ? 'If you turn off auto-renew' : 'Turn auto-renew back on'}</p>
                <p className="type-body-sm text-fg-secondary">{on ? 'Your current plan remains active until its renewal date.' : 'Choose your plan again and tick the auto-renew box.'}</p>
              </Card>
            </div>
          </div>
        )}
      </Body>
      <ScreenFooter>
        {on ? (
          <Link to="/app/plan/cancel" className={cn(buttonClass({ variant: 'secondary' }), 'w-full lg:w-auto')}>
            Turn off auto-renew
          </Link>
        ) : (
          <Link to="/app/plan/choose" className={cn(buttonClass(), 'w-full lg:w-auto')}>
            Choose a plan
          </Link>
        )}
      </ScreenFooter>
    </Page>
  );
}

/** Review cancellation: Figma 31:1688. POST /billing/cancel ends the plan at the period end. */
export function CancelPlanPage() {
  const { data } = useMoneyOverview();
  const { cancel } = useBillingActions();
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const end = shortDate(data?.billing.currentPeriodEnd);
  const go = async () => {
    setError(undefined);
    try {
      await cancel.mutateAsync();
      navigate('/app/plan');
    } catch {
      setError(MONEY_ERROR);
    }
  };
  return (
    <Page>
      <ScreenHeader back="/app/plan/renewal" backLabel="Cancel plan" title="Review cancellation" />
      <Body>
        <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
          <p className="type-body-sm text-fg-secondary">Access continues until</p>
          <p className="type-display">{end || 'the end of this cycle'}</p>
          <p className="type-body-sm text-fg-secondary">After that, your account moves to the Free version. You will not be charged again.</p>
        </div>
        <Card className="flex flex-col gap-1">
          <p className="type-subtitle">Moving to pay as you go?</p>
          <p className="type-body-sm text-fg-secondary">You can buy credits after your plan ends. You cannot switch to pay as you go while this plan is active.</p>
        </Card>
        {error && <Banner tone="danger" title={error} />}
      </Body>
      <ScreenFooter>
        <Button variant="danger" loading={cancel.isPending} onClick={() => void go()} className="w-full lg:w-auto">
          Cancel plan
        </Button>
        <Link to="/app/plan" className={cn(buttonClass({ variant: 'ghost' }), 'w-full lg:w-auto')}>
          Keep my plan
        </Link>
      </ScreenFooter>
    </Page>
  );
}

/** Invoices: Figma 31:1624. Venddly's own charges only; customer receipts live with each order. */
export function InvoicesPage() {
  const { data, isPending } = useInvoices();
  return (
    <Page>
      <ScreenHeader back="/app/plan" backLabel="Billing" title="Invoices" subtitle="Venddly charges and credit purchases." />
      <Body>
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
          <Card className="flex flex-col">
            <p className="type-subtitle pb-2">Billing history</p>
            {isPending ? (
              <Skeleton className="h-24" />
            ) : !data?.items.length ? (
              <p className="type-body-sm border-t border-line py-3 text-fg-secondary">No invoices yet.</p>
            ) : (
              data.items.map((i) => (
                <div key={i.id} className="flex items-center gap-3 border-t border-line py-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-label">{invoiceTitle(i.type, i.issuedAt)}</span>
                    <span className="type-caption text-fg-secondary">
                      {i.invoiceNumber} · {shortDate(i.issuedAt)}
                      {i.totalKobo ? ` · ${formatNairaFromKobo(i.totalKobo)}` : ''}
                    </span>
                  </span>
                  <Badge tone={i.status === 'PAID' ? 'success' : i.status === 'VOID' ? 'neutral' : 'warning'}>{i.status === 'PAID' ? 'Paid' : i.status === 'VOID' ? 'Void' : 'Due'}</Badge>
                </div>
              ))
            )}
          </Card>
          <Card className="flex flex-col gap-1">
            <p className="type-subtitle">Invoices vs. customer receipts</p>
            <p className="type-body-sm text-fg-secondary">Invoices are from Venddly. Customer sales receipts show your store as the seller.</p>
          </Card>
        </div>
      </Body>
    </Page>
  );
}

const REASON: Record<string, string> = {
  TOPUP: 'Top-up',
  PLAN_ALLOWANCE: 'Plan allowance',
  CONVERSATION: 'AI conversation',
  EXPIRY: 'Expired',
  REFUND: 'Refund',
  ADJUSTMENT: 'Adjustment',
  BONUS: 'Bonus',
};

/** Credit usage history (no Figma frame): GET /billing/credits/ledger. */
export function CreditHistoryPage() {
  const { data, isPending } = useLedger();
  return (
    <Page>
      <ScreenHeader back="/app/plan" backLabel="Plan and credits" title="Credit history" subtitle="Credits added, used, and expired." />
      <Body>
        <Card className="flex flex-col">
          {isPending ? (
            <Skeleton className="h-24" />
          ) : !data?.items.length ? (
            <p className="type-body-sm py-2 text-fg-secondary">No credit activity yet.</p>
          ) : (
            data.items.map((e, idx) => (
              <div key={e.id} className={cn('flex items-center gap-3 py-3', idx > 0 && 'border-t border-line')}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="type-label">{REASON[e.reason] ?? e.reason}</span>
                  <span className="type-caption text-fg-secondary">
                    {shortDate(e.createdAt)}
                    {e.expiresAt && e.deltaCredits > 0 ? ` · ${Date.parse(e.expiresAt) < Date.now() ? 'expired' : 'expires'} ${shortDate(e.expiresAt)}` : ''}
                  </span>
                </span>
                <span className={cn('type-label tabular-nums', e.deltaCredits > 0 ? 'text-success' : 'text-fg-secondary')}>
                  {e.deltaCredits > 0 ? '+' : ''}
                  {fmt(e.deltaCredits)}
                </span>
              </div>
            ))
          )}
        </Card>
      </Body>
    </Page>
  );
}
