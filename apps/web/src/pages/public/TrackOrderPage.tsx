import { useQuery } from '@tanstack/react-query';
import { formatNairaFromKobo, type OrderStatus } from '@venddly/shared';
import { CheckCircle2, Circle, MapPin, PackageSearch } from 'lucide-react';
import { useParams } from 'react-router';
import { api } from '../../api';
import { getPublicOrder, queryKeys } from '../../api/endpoints';
import { StateScreen } from '../../components/states/StateScreen';

const TIMELINE: Array<{ status: OrderStatus; label: string }> = [
  { status: 'PAID', label: 'Paid' },
  { status: 'PROCESSING', label: 'Processing' },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
  { status: 'DELIVERED', label: 'Delivered' },
];

/** Statuses that are not steps on the delivery timeline get a plain sentence instead. */
const OFF_TIMELINE: Partial<Record<OrderStatus, string>> = {
  PENDING_APPROVAL: 'The store is reviewing this order.',
  PENDING_PAYMENT: 'Waiting for payment.',
  CANCELED: 'This order was canceled.',
  REFUNDED: 'This order was refunded.',
  DISPUTED: 'This payment is under review by the bank.',
};

/**
 * Buyer order tracking and receipt (P0, no login). Buyers never see the Venddly brand
 * as the seller: the store is the seller, Paystack processes payment.
 */
export function TrackOrderPage() {
  const { trackingToken = '' } = useParams();
  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.publicOrder(trackingToken),
    queryFn: () => getPublicOrder(api, trackingToken),
    retry: false,
  });

  const current = data ? TIMELINE.findIndex((st) => st.status === data.status) : -1;
  const row = { display: 'flex', justifyContent: 'space-between', gap: '0.75rem', padding: '0.75rem 1.1rem', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.9rem' } as const;

  return (
    <main style={{ minHeight: '100dvh', background: 'var(--bg)', padding: '2.5rem 1.25rem' }}>
      <div style={{ maxWidth: 460, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        {isPending && (
          <>
            <div className="skeleton" style={{ height: 56, width: 220, borderRadius: 10 }} />
            <div className="skeleton" style={{ height: 200, borderRadius: 16 }} />
          </>
        )}
        {isError && (
          <div className="card-raised">
            <StateScreen icon={PackageSearch} title="We could not find this order" body="Check the link the store sent you, or message the store on WhatsApp." />
          </div>
        )}
        {data && (
          <>
            <header className="animate-fade-up" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <span className="vd-avatar" style={{ width: 44, height: 44, fontSize: '1.1rem' }} aria-hidden>
                {data.storeName.slice(0, 1).toUpperCase()}
              </span>
              <span>
                <span style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-3)', fontWeight: 600 }}>{data.storeName}</span>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>Order #{data.orderNumber}</h1>
              </span>
            </header>

            {OFF_TIMELINE[data.status] && (
              <p role="status" className="card" style={{ margin: 0, padding: '0.9rem 1.1rem', fontWeight: 700, fontSize: '0.9rem', borderColor: 'rgba(245,158,11,0.35)', background: 'color-mix(in srgb, #f59e0b 8%, var(--surface))' }}>
                {OFF_TIMELINE[data.status]}
              </p>
            )}

            <section className="card-raised animate-fade-up-1" style={{ padding: '1.25rem 1.4rem' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)', margin: '0 0 0.9rem' }}>Progress</p>
              <ol aria-label="Order progress" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.85rem' }}>
                {TIMELINE.map((step, i) => {
                  const reached = current >= i;
                  const now = current === i;
                  return (
                    <li key={step.status} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }} aria-current={now ? 'step' : undefined}>
                      {reached ? <CheckCircle2 size={20} color="#16a34a" aria-hidden /> : <Circle size={20} color="var(--text-3)" aria-hidden />}
                      <span style={{ fontSize: '0.95rem', fontWeight: reached ? 700 : 500, color: reached ? 'var(--text)' : 'var(--text-3)' }}>{step.label}</span>
                      {now && <span className="badge" style={{ marginLeft: 'auto', background: 'rgba(99,102,241,0.12)', color: '#818CF8' }}>Now</span>}
                    </li>
                  );
                })}
              </ol>
            </section>

            <section className="card animate-fade-up-2" style={{ padding: 0, overflow: 'hidden' }}>
              <p style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)', margin: 0, padding: '1rem 1.1rem 0.5rem' }}>Receipt</p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {data.items.map((item, i) => (
                  <li key={i} style={row}>
                    <span>
                      {item.quantity} x {item.name}
                      {item.variantLabel && <span style={{ color: 'var(--text-3)' }}> ({item.variantLabel})</span>}
                    </span>
                    <span className="mono">{formatNairaFromKobo(item.unitPriceKobo * item.quantity)}</span>
                  </li>
                ))}
                <li style={{ ...row, color: 'var(--text-2)' }}>
                  <span>Delivery</span>
                  <span className="mono">{formatNairaFromKobo(data.deliveryFeeKobo)}</span>
                </li>
                <li style={{ ...row, borderBottom: 'none', background: 'var(--surface-raised)', fontWeight: 800, fontSize: '1rem' }}>
                  <span>Total</span>
                  <span className="mono">{formatNairaFromKobo(data.totalKobo)}</span>
                </li>
              </ul>
              {data.deliveryAddress && (
                <p style={{ margin: 0, padding: '0.85rem 1.1rem', fontSize: '0.84rem', color: 'var(--text-2)', borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <MapPin size={15} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden /> Delivering to {data.deliveryAddress}
                </p>
              )}
            </section>

            <p style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-3)', margin: 0 }}>{data.soldByLabel}</p>
          </>
        )}
      </div>
    </main>
  );
}
