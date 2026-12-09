import { formatNairaFromKobo } from '@venddly/shared';
import { Info, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { DetailHeader, Notice } from '../../components/vm/DetailHeader';
import { isAfterPayout } from '../../features/orders/ordersModel';
import { ACTION_ERROR, useOrder, useOrderActions } from '../../features/orders/useOrders';

/** Refund "/app/orders/:id/refund": Figma flows (31:1863, 31:1900) in VendorMind's Wallet card layout. */
export function RefundPage() {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const { data } = useOrder(orderId);
  const actions = useOrderActions(orderId);
  const [amount, setAmount] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);
  const [errors, setErrors] = useState<{ amount?: string; reason?: string; form?: string }>({});
  const back = `/app/orders/${orderId}`;

  if (!data) return <div className="skeleton" style={{ height: 320, borderRadius: 16 }} aria-busy />;
  const o = data.order;
  const amountText = amount ?? String(o.totalKobo / 100);
  const amountKobo = Math.round(Number(amountText.replace(/[,\s₦]/g, '')) * 100);
  const afterPayout = isAfterPayout(o.paidAt);
  const owed = Number.isFinite(amountKobo) ? Math.min(Math.max(amountKobo, 0), o.totalKobo) : 0;

  const submit = async () => {
    const next: typeof errors = {};
    if (!Number.isFinite(amountKobo) || amountKobo <= 0) next.amount = 'Enter an amount above ₦0.';
    else if (amountKobo > o.totalKobo) next.amount = `You can refund up to ${formatNairaFromKobo(o.totalKobo)}.`;
    if (!reason.trim()) next.reason = 'Add a short reason. The customer sees it.';
    setErrors(next);
    if (next.amount || next.reason) return;
    try {
      await actions.refund.mutateAsync({ ...(amountKobo === o.totalKobo ? {} : { amountKobo }), reason: reason.trim(), restockItems: restock });
      navigate(back, { replace: true });
    } catch {
      setErrors({ form: ACTION_ERROR });
    }
  };

  return (
    <div>
      <DetailHeader back={back} backLabel={`Order #${o.orderNumber}`} title={afterPayout ? 'Refund after payout' : 'Refund customer'} sub={`${data.customer.name ?? 'Customer'} paid ${formatNairaFromKobo(o.totalKobo)} for this order.`} />
      <div className="vd-detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {errors.form && <Notice tone="danger" title={errors.form} />}
          <section className="card-raised animate-fade-up-1" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 1.1rem' }}>Refund details</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label className="vd-field-label" htmlFor="refund-amount">Amount (₦)</label>
                <input id="refund-amount" className="input mono" inputMode="decimal" value={amountText} aria-invalid={Boolean(errors.amount)} onChange={(e) => setAmount(e.target.value)} />
                {errors.amount ? <p className="vd-field-error">{errors.amount}</p> : <p style={{ margin: '0.35rem 0 0', fontSize: '0.74rem', color: 'var(--text-3)' }}>Up to {formatNairaFromKobo(o.totalKobo)}. Enter less for a part refund.</p>}
              </div>
              <div>
                <label className="vd-field-label" htmlFor="refund-reason">Reason</label>
                <input id="refund-reason" className="input" placeholder="Customer changed mind" value={reason} aria-invalid={Boolean(errors.reason)} onChange={(e) => setReason(e.target.value)} />
                {errors.reason ? <p className="vd-field-error">{errors.reason}</p> : <p style={{ margin: '0.35rem 0 0', fontSize: '0.74rem', color: 'var(--text-3)' }}>The customer sees this.</p>}
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#6366F1' }} />
                Put the items back in stock
              </label>
            </div>
          </section>
          <div className="vd-actions animate-fade-up-2">
            <button type="button" className="btn-danger" disabled={actions.refund.isPending} onClick={() => void submit()}>
              <RotateCcw size={14} /> {actions.refund.isPending ? 'Refunding...' : 'Refund customer'}
            </button>
            <Link to={back} className="btn-ghost" style={{ textDecoration: 'none' }}>
              Cancel
            </Link>
          </div>
        </div>

        <aside className="vd-detail-aside" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {afterPayout && (
            <div className="pricing-card vd-wallet-banner animate-fade-up-1" style={{ padding: '1.5rem', borderColor: 'rgba(239,68,68,0.35)' }}>
              <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#f87171' }}>Already paid out</p>
              <p style={{ margin: '0.6rem 0 0.2rem', fontSize: '0.8rem', opacity: 0.75 }}>Amount you will owe after the refund</p>
              <p className="mono" style={{ margin: 0, fontSize: '2rem', fontWeight: 800 }}>{formatNairaFromKobo(owed)}</p>
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', opacity: 0.75 }}>Order #{o.orderNumber} was already paid out to you.</p>
            </div>
          )}
          <div className="card animate-fade-up-2" style={{ padding: '1.25rem' }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Info size={15} color="#818CF8" /> {afterPayout ? 'How Venddly recovers it' : 'How refunds work'}
            </h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-2)', lineHeight: 1.65 }}>
              {afterPayout
                ? 'From your next payouts, then part of future payouts if needed. You can also pay it back yourself.'
                : 'The refund goes back through Paystack. Paystack fees may not be returned.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
