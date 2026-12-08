import { formatNairaFromKobo } from '@venddly/shared';
import { ArrowLeft, Check } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { OrderDetail } from '../../api/orders';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button, buttonClass } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/cn';
import { canRefund, deliverySteps, nextAction, orderBadge } from './ordersModel';
import { ACTION_ERROR, useOrder, useOrderActions } from './useOrders';

export function timeAgo(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

const minutesLeft = (iso: string) => Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 60_000));

function Section({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('flex flex-col gap-2 rounded-lg border border-line bg-surface p-4 lg:rounded-none lg:border-0 lg:border-t lg:bg-transparent lg:px-0', className)}>
      {title && <h2 className="type-title lg:type-subtitle">{title}</h2>}
      {children}
    </section>
  );
}

function Row({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <p className={cn('flex justify-between gap-3', strong ? 'type-label' : 'type-body-sm')}>
      <span className={strong ? '' : 'text-fg-secondary'}>{label}</span>
      <span className={strong ? 'type-subtitle' : ''}>{value}</span>
    </p>
  );
}

/**
 * One order. Phone: full screen (Figma 27:2272 Paid, 29:1789 Awaiting payment, 32:1758 Link resent,
 * 31:2139 Over limit). Desktop: the right panel of "Venddly Web · Orders" (27:1616, 29:2673).
 */
export function OrderDetailView({ id, backTo }: { id: string; backTo: string }) {
  const { data, isPending, isError, refetch } = useOrder(id);
  if (isPending) {
    return (
      <div className="flex flex-col gap-3 p-4 lg:p-0" aria-busy>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex flex-col items-start gap-2 p-4 lg:p-0">
        <p className="type-label">We could not open this order.</p>
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <Detail key={id} d={data} backTo={backTo} />;
}

function Detail({ d, backTo }: { d: OrderDetail; backTo: string }) {
  const o = d.order;
  const actions = useOrderActions(o.id);
  const [error, setError] = useState<string>();
  const [resent, setResent] = useState(false);
  const [splitLinks, setSplitLinks] = useState<string[] | null>(null);
  const [limitRequested, setLimitRequested] = useState(false);
  const badge = orderBadge(o.status);
  const customer = d.customer.name ?? 'Customer';
  const next = nextAction(o.status);
  const dispute = d.disputes.find((x) => x.status === 'OPEN' || x.status === 'UNDER_REVIEW');
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const run = async (fn: () => Promise<unknown>, after?: () => void) => {
    setError(undefined);
    try {
      await fn();
      after?.();
    } catch {
      setError(ACTION_ERROR);
    }
  };

  const items = (
    <>
      {d.items.map((i) => (
        <Row
          key={i.id}
          label={`${i.name}${i.variantLabel ? `, ${i.variantLabel}` : ''}${i.quantity > 1 ? ` ×${i.quantity}` : ''}`}
          value={formatNairaFromKobo(i.unitPriceKobo * i.quantity)}
        />
      ))}
      {o.deliveryFeeKobo > 0 && <Row label="Delivery" value={formatNairaFromKobo(o.deliveryFeeKobo)} />}
    </>
  );

  // Footer buttons by state.
  let footer: ReactNode = null;
  if (o.status === 'PENDING_APPROVAL') {
    footer = (
      <>
        {!limitRequested && (
          <Button
            className="w-full"
            loading={actions.overLimit.isPending && actions.overLimit.variables === 'REQUEST_HIGHER_LIMIT'}
            onClick={() => void run(() => actions.overLimit.mutateAsync('REQUEST_HIGHER_LIMIT'), () => setLimitRequested(true))}
          >
            Request a higher limit
          </Button>
        )}
        <Button
          variant={limitRequested ? 'primary' : 'ghost'}
          className="w-full"
          loading={actions.overLimit.isPending && actions.overLimit.variables === 'SPLIT_PAYMENT'}
          onClick={() => void run(() => actions.overLimit.mutateAsync('SPLIT_PAYMENT').then((r) => setSplitLinks(r.paymentLinks ?? [])))}
        >
          Split into two payments
        </Button>
        <Button variant="ghost" className="w-full" onClick={() => void run(() => actions.overLimit.mutateAsync('CANCEL'))}>
          Cancel order
        </Button>
      </>
    );
  } else if (o.status === 'PENDING_PAYMENT') {
    footer = resent ? (
      <Link to={backTo} className={cn(buttonClass(), 'w-full')}>
        Back to orders
      </Link>
    ) : (
      <>
        <Button className="w-full" loading={actions.resend.isPending} onClick={() => void run(() => actions.resend.mutateAsync(), () => setResent(true))}>
          Resend payment link
        </Button>
        <Button variant="ghost" className="w-full" onClick={() => void run(() => actions.setStatus.mutateAsync('CANCELED'))}>
          Cancel order
        </Button>
      </>
    );
  } else if (next || canRefund(o.status)) {
    footer = (
      <>
        {next && (
          <Button className="w-full" loading={actions.setStatus.isPending} onClick={() => void run(() => actions.setStatus.mutateAsync(next.status))}>
            {next.label}
          </Button>
        )}
        {canRefund(o.status) && (
          <Link to={`/app/orders/${o.id}/refund`} className={cn(buttonClass({ variant: next ? 'ghost' : 'secondary' }), 'w-full')}>
            Refund
          </Link>
        )}
      </>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:border-0 lg:bg-transparent lg:p-0 lg:pb-3">
        <Link to={backTo} aria-label="Back to orders" className="flex size-11 items-center justify-center rounded-full bg-subtle lg:hidden">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <h1 className="type-title flex-1">Order #{o.orderNumber}</h1>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </header>

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 lg:gap-3 lg:p-0" aria-live="polite">
        {error && <Banner tone="danger" title={error} />}

        {o.status === 'PENDING_APPROVAL' ? (
          <>
            <div className="flex flex-col gap-2 rounded-lg bg-warning-subtle p-4">
              <p className="type-caption uppercase text-warning">Over limit</p>
              <p className="type-subtitle">This order exceeds your item limit</p>
              <p className="type-body-sm text-fg-secondary">
                The customer hasn't been charged. Request a higher limit before asking for payment, split it into two payments, or cancel the order.
              </p>
            </div>
            {limitRequested && (
              <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4" role="status">
                <p className="type-subtitle flex items-center gap-2">
                  <Check className="size-5" strokeWidth={1.5} aria-hidden /> Request sent
                </p>
                <p className="type-body-sm text-fg-secondary">We'll tell you when your limit changes. The order waits until then.</p>
              </div>
            )}
            <Section title={`Order #${o.orderNumber} · ${customer}`}>{items}</Section>
            <Link to="/app/money/level" className="type-label text-accent">
              See your store level and limits
            </Link>
          </>
        ) : (
          <>
            {resent && (
              <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4" role="status">
                <p className="type-subtitle flex items-center gap-2">
                  <Check className="size-5" strokeWidth={1.5} aria-hidden /> Payment link resent
                </p>
                <p className="type-body-sm text-fg-secondary">Sent to {customer} in WhatsApp. The order is still awaiting payment.</p>
              </div>
            )}
            {splitLinks && splitLinks.length > 0 && (
              <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4" role="status">
                <p className="type-subtitle">Split into {splitLinks.length} payments</p>
                <p className="type-body-sm text-fg-secondary">The AI sends the first payment link to {customer} in WhatsApp.</p>
              </div>
            )}
            {dispute && (
              <Link to={`/app/orders/${o.id}/disputes/${dispute.id}`} className="flex flex-col gap-1 rounded-lg bg-danger-subtle p-4">
                <p className="type-caption uppercase text-danger">Dispute open</p>
                <p className="type-subtitle">{formatNairaFromKobo(dispute.amountKobo)} is held</p>
                <p className="type-body-sm text-fg-secondary">{dispute.reason ?? 'The customer disputed this payment.'} Tap to respond.</p>
              </Link>
            )}

            <Section className="lg:border-t-0 lg:pt-0">
              <p className="type-title lg:type-body-sm lg:text-fg-secondary">
                {customer}
                <span className="hidden lg:inline">{o.deliveryAddress ? ` · ${o.deliveryAddress}` : ''}</span>
              </p>
              {o.status === 'PENDING_PAYMENT' ? (
                <p className="type-body-sm text-fg-secondary">Payment link sent {resent ? 'just now' : timeAgo(o.createdAt)}.</p>
              ) : (
                o.deliveryAddress && <p className="type-body-sm text-fg-secondary lg:hidden">{o.deliveryAddress}</p>
              )}
            </Section>

            <Section title={o.status === 'PENDING_PAYMENT' ? 'Items' : <span className="lg:sr-only">Payment summary</span>}>
              {items}
              {o.status !== 'PENDING_PAYMENT' && (
                <div className="mt-1 border-t border-line pt-3">
                  <Row strong label="Total" value={formatNairaFromKobo(o.totalKobo)} />
                </div>
              )}
            </Section>

            {o.status === 'PENDING_PAYMENT' && o.reservation && !o.reservation.released && minutesLeft(o.reservation.expiresAt) > 0 && (
              <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4">
                <p className="type-subtitle">Stock reserved</p>
                <p className="type-body-sm text-fg-secondary">Held for {minutesLeft(o.reservation.expiresAt)} more minutes. Then it goes back on sale.</p>
              </div>
            )}

            {['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.status) && (
              <Section title={<span className="lg:type-caption lg:text-fg-secondary">Delivery status</span>}>
                <div className="flex flex-wrap gap-2">
                  {deliverySteps(o.status).map((s) => (
                    <span
                      key={s.label}
                      className={cn(
                        'type-caption rounded-full px-2 py-1',
                        s.state === 'current' ? 'bg-accent-subtle text-accent' : 'bg-subtle text-fg-secondary',
                        s.state === 'todo' && 'lg:hidden',
                      )}
                    >
                      {s.state === 'done' && <Check className="mr-1 inline size-3" strokeWidth={2} aria-hidden />}
                      {s.label}
                    </span>
                  ))}
                </div>
                <p className="type-body-sm text-fg-secondary lg:hidden">
                  {o.status === 'PAID' ? 'Paid. Pack it when you are ready.' : `Currently ${orderBadgeLong(o.status)}`}
                </p>
              </Section>
            )}

            {d.refunds.length > 0 && (
              <Section title="Refunds">
                {d.refunds.map((r) => (
                  <Row key={r.id} label={r.reason ?? 'Refund'} value={formatNairaFromKobo(r.amountKobo)} />
                ))}
              </Section>
            )}

            {d.customer.phoneNumber && o.status !== 'PENDING_PAYMENT' && (
              <Link to={`/app/inbox?q=${encodeURIComponent(customer)}`} className={cn(buttonClass({ variant: 'secondary' }), 'w-full lg:hidden')}>
                Message {customer}
              </Link>
            )}
          </>
        )}
      </div>

      {footer && (
        <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:pt-4">
          {footer}
        </footer>
      )}
    </div>
  );
}

const orderBadgeLong = (s: string) => (s === 'PROCESSING' ? 'packed' : s === 'OUT_FOR_DELIVERY' ? 'out for delivery' : 'delivered');
