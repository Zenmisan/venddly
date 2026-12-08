import { formatNairaFromKobo } from '@venddly/shared';
import { Check, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { OrderDetail } from '../../api/orders';
import { Button, buttonClass } from '../../components/ui/Button';
import { cn } from '../../lib/cn';
import { Skeleton } from '../../components/ui/Skeleton';
import { formatPhone } from '../inbox/ConversationThread';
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

/** VendorMind drawer section: uppercase label, then rows. */
function Section({ title, children }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div>
      {title && <h4 className="vd-drawer-label">{title}</h4>}
      <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.84rem' }}>{children}</div>
    </div>
  );
}

function Row({ label, value, strong }: { label: ReactNode; value: ReactNode; strong?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', borderBottom: strong ? 'none' : '1px solid var(--border-subtle)', paddingBottom: '0.35rem', fontWeight: strong ? 800 : undefined }}>
      <span style={{ color: strong ? 'var(--text)' : 'var(--text-2)' }}>{label}</span>
      <span className="mono" style={{ fontWeight: strong ? 800 : 600, color: strong ? 'var(--brand-hover)' : undefined, textAlign: 'right' }}>{value}</span>
    </div>
  );
}

function Notice({ tone, children, role }: { tone: 'success' | 'warning' | 'danger'; children: ReactNode; role?: string }) {
  const c = { success: ['rgba(22,163,74,0.08)', 'rgba(22,163,74,0.2)'], warning: ['rgba(245,158,11,0.08)', 'rgba(245,158,11,0.2)'], danger: ['rgba(239,68,68,0.08)', 'rgba(239,68,68,0.2)'] }[tone];
  return (
    <div role={role} style={{ display: 'grid', gap: '0.25rem', padding: '0.85rem 1rem', background: c[0], border: `1px solid ${c[1]}`, borderRadius: 10, fontSize: '0.8rem', color: 'var(--text-2)' }}>
      {children}
    </div>
  );
}
const noticeTitle = { margin: 0, fontWeight: 700, fontSize: '0.86rem', color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '0.4rem' } as const;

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
        <Button variant="danger" className="w-full" onClick={() => void run(() => actions.overLimit.mutateAsync('CANCEL'))}>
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
        <Button variant="danger" className="w-full" onClick={() => void run(() => actions.setStatus.mutateAsync('CANCELED'))}>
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
          <Link to={`/app/orders/${o.id}/refund`} className={cn(buttonClass({ variant: 'danger' }), 'w-full')}>
            Refund
          </Link>
        )}
      </>
    );
  }

  const tone = TONE[badge.tone] ?? TONE.neutral!;
  return (
    <>
      {/* Drawer Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', padding: '1.5rem', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Order Details</h2>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-3)', margin: '0.15rem 0 0' }}>ID: #{o.orderNumber}</p>
        </div>
        <Link to={backTo} className="btn-ghost" style={{ padding: '0.4rem', border: 'none' }} aria-label="Close order">
          <X size={16} />
        </Link>
      </div>

      {/* Drawer Content */}
      <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', display: 'grid', gap: '1.5rem', alignContent: 'start' }} aria-live="polite">
        {error && (
          <Notice tone="danger" role="alert">
            <p style={noticeTitle}>{error}</p>
          </Notice>
        )}

        {/* Status and Actions Card */}
        <div className="card" style={{ padding: '1.25rem', display: 'grid', gap: '0.875rem' }}>
          <div>
            <span className="vd-drawer-label" style={{ margin: 0 }}>Current Status</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
              <span className="badge" style={{ background: tone.bg, color: tone.color, fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}>{badge.label}</span>
            </div>
          </div>
          {['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(o.status) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }} aria-label="Delivery status">
              {deliverySteps(o.status).map((st) => (
                <span key={st.label} className="badge" style={st.state === 'current' ? { background: 'rgba(99,102,241,0.12)', color: '#818CF8' } : st.state === 'done' ? { background: 'rgba(22,163,74,0.1)', color: '#16a34a' } : { background: 'var(--surface-raised)', color: 'var(--text-3)' }}>
                  {st.state === 'done' && <Check size={11} aria-hidden />}
                  {st.label}
                </span>
              ))}
            </div>
          )}
          {footer && (
            <div>
              <span className="vd-drawer-label" style={{ margin: 0 }}>Actions</span>
              <div style={{ display: 'grid', gap: '0.5rem', marginTop: '0.5rem' }}>{footer}</div>
            </div>
          )}
        </div>

        {o.status === 'PENDING_APPROVAL' && (
          <Notice tone="warning">
            <p style={noticeTitle}>This order exceeds your item limit</p>
            The customer hasn't been charged. Request a higher limit before asking for payment, split it into two payments, or cancel the order.
            <Link to="/app/money/level" style={{ color: '#818CF8', fontWeight: 600 }}>See your store level and limits</Link>
          </Notice>
        )}
        {limitRequested && (
          <Notice tone="success" role="status">
            <p style={noticeTitle}><Check size={15} aria-hidden /> Request sent</p>
            We'll tell you when your limit changes. The order waits until then.
          </Notice>
        )}
        {resent && (
          <Notice tone="success" role="status">
            <p style={noticeTitle}><Check size={15} aria-hidden /> Payment link resent</p>
            Sent to {customer} in WhatsApp. The order is still awaiting payment.
          </Notice>
        )}
        {splitLinks && splitLinks.length > 0 && (
          <Notice tone="success" role="status">
            <p style={noticeTitle}>Split into {splitLinks.length} payments</p>
            The AI sends the first payment link to {customer} in WhatsApp.
          </Notice>
        )}
        {dispute && (
          <Link to={`/app/orders/${o.id}/disputes/${dispute.id}`} style={{ textDecoration: 'none' }}>
            <Notice tone="danger">
              <p style={{ ...noticeTitle, color: '#ef4444' }}>Dispute open: {formatNairaFromKobo(dispute.amountKobo)} is held</p>
              {dispute.reason ?? 'The customer disputed this payment.'} Tap to respond.
            </Notice>
          </Link>
        )}
        {o.status === 'PENDING_PAYMENT' && o.reservation && !o.reservation.released && minutesLeft(o.reservation.expiresAt) > 0 && (
          <Notice tone="success">
            <p style={noticeTitle}>Stock reserved</p>
            Held for {minutesLeft(o.reservation.expiresAt)} more minutes. Then it goes back on sale.
          </Notice>
        )}

        {/* Customer details */}
        <Section title="Customer Details">
          <Row label="Name" value={customer} />
          {d.customer.phoneNumber && <Row label="WhatsApp Number" value={formatPhone(d.customer.phoneNumber)} />}
          {o.deliveryAddress && <Row label="Delivery address" value={o.deliveryAddress} />}
          <Row label="Date Created" value={new Date(o.createdAt).toLocaleString()} />
          {o.status === 'PENDING_PAYMENT' && <Row label="Payment link sent" value={resent ? 'just now' : timeAgo(o.createdAt)} />}
          {d.customer.phoneNumber && (
            <Link to={`/app/inbox?q=${encodeURIComponent(customer)}`} className="btn-ghost btn-sm" style={{ justifyContent: 'center', textDecoration: 'none', marginTop: '0.25rem' }}>
              Message {customer}
            </Link>
          )}
        </Section>

        {/* Order Items */}
        <div>
          <h4 className="vd-drawer-label">Order Items</h4>
          <div className="card" style={{ overflow: 'hidden' }}>
            {d.items.map((i, idx) => (
              <div key={i.id} style={{ padding: '0.85rem 1rem', display: 'flex', justifyContent: 'space-between', gap: '0.75rem', borderBottom: idx === d.items.length - 1 && o.deliveryFeeKobo === 0 ? 'none' : '1px solid var(--border-subtle)', fontSize: '0.84rem' }}>
                <span style={{ fontWeight: 600 }}>
                  {i.quantity > 1 ? `${i.quantity}x ` : ''}
                  {i.name}
                  {i.variantLabel ? `, ${i.variantLabel}` : ''}
                </span>
                <span className="mono">{formatNairaFromKobo(i.unitPriceKobo * i.quantity)}</span>
              </div>
            ))}
            {o.deliveryFeeKobo > 0 && (
              <div style={{ padding: '0.85rem 1rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: 'var(--text-2)' }}>
                <span>Delivery</span>
                <span className="mono">{formatNairaFromKobo(o.deliveryFeeKobo)}</span>
              </div>
            )}
            <div style={{ padding: '1rem', background: 'var(--surface-raised)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border)', fontSize: '0.9rem', fontWeight: 800 }}>
              <span>Total Amount</span>
              <span className="mono" style={{ color: 'var(--brand-hover)', fontSize: '1rem' }}>{formatNairaFromKobo(o.totalKobo)}</span>
            </div>
          </div>
        </div>

        {d.refunds.length > 0 && (
          <Section title="Refunds">
            {d.refunds.map((r) => (
              <Row key={r.id} label={r.reason ?? 'Refund'} value={formatNairaFromKobo(r.amountKobo)} />
            ))}
          </Section>
        )}
      </div>
    </>
  );
}

/** VendorMind status colours for the order badge tones. */
const TONE: Record<string, { bg: string; color: string }> = {
  warning: { bg: 'rgba(245,158,11,0.1)', color: '#d97706' },
  accent: { bg: 'rgba(22,163,74,0.1)', color: '#16a34a' },
  success: { bg: 'rgba(22,163,74,0.1)', color: '#16a34a' },
  danger: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444' },
  neutral: { bg: 'rgba(107,114,128,0.12)', color: '#9ca3af' },
};

