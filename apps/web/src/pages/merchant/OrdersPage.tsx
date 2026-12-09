import { formatNairaFromKobo, type OrderStatus } from '@venddly/shared';
import { AlertTriangle, CheckCircle, Clock3, CreditCard, Download, Eye, PackageCheck, RefreshCw, Search, ShoppingBag, Truck, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { OrderRow } from '../../api/orders';
import { formatPhone } from '../../features/inbox/ConversationThread';
import { OrderDetailView } from '../../features/orders/OrderDetailView';
import { useOrderFilter } from '../../features/orders/OrderList';
import { ORDER_FILTERS, orderBadge } from '../../features/orders/ordersModel';
import { useOrderList } from '../../features/orders/useOrders';

const PAID: readonly OrderStatus[] = ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

/** VendorMind's statusStyle, over Venddly's order statuses. */
export const statusStyle: Record<OrderStatus, { bg: string; color: string; Icon: typeof Clock3 }> = {
  PENDING_APPROVAL: { bg: 'rgba(245,158,11,0.1)', color: '#d97706', Icon: AlertTriangle },
  PENDING_PAYMENT: { bg: 'rgba(245,158,11,0.1)', color: '#d97706', Icon: Clock3 },
  PAID: { bg: 'rgba(22,163,74,0.1)', color: '#16a34a', Icon: CheckCircle },
  PROCESSING: { bg: 'rgba(22,163,74,0.1)', color: '#16a34a', Icon: CheckCircle },
  OUT_FOR_DELIVERY: { bg: 'rgba(59,130,246,0.1)', color: '#3b82f6', Icon: Truck },
  DELIVERED: { bg: 'rgba(59,130,246,0.1)', color: '#3b82f6', Icon: Truck },
  CANCELED: { bg: 'rgba(107,114,128,0.1)', color: '#6b7280', Icon: XCircle },
  REFUNDED: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444', Icon: XCircle },
  DISPUTED: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444', Icon: AlertTriangle },
};

function paymentText(s: OrderStatus): string {
  switch (s) {
    case 'PENDING_APPROVAL':
      return 'Over your limit, needs you';
    case 'PENDING_PAYMENT':
      return 'Awaiting payment';
    case 'PAID':
      return 'Paid via Paystack';
    case 'PROCESSING':
      return 'Paid, packed';
    case 'OUT_FOR_DELIVERY':
      return 'Paid, out for delivery';
    case 'DELIVERED':
      return 'Fulfilled';
    case 'REFUNDED':
      return 'Refunded';
    case 'DISPUTED':
      return 'Payment disputed';
    default:
      return 'Cancelled';
  }
}

const customerLabel = (o: OrderRow) => o.customer.name ?? (o.customer.phoneNumber ? formatPhone(o.customer.phoneNumber) : 'Customer');

/** Orders "/app/orders": VendorMind's Orders.tsx (stats, toolbar, table, detail drawer) on Venddly's orders. */
export function OrdersPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const filter = useOrderFilter();
  const backTo = `/app/orders${filter.qs}`;
  const all = useOrderList('all');
  const list = useOrderList(filter.id);
  const [query, setQuery] = useState('');

  const allRows = all.data?.items ?? [];
  const rows = (list.data?.items ?? []).filter((o) => {
    const q = query.trim().toLowerCase();
    return !q || o.orderNumber.toLowerCase().includes(q) || (o.customer.name ?? '').toLowerCase().includes(q) || (o.customer.phoneNumber ?? '').includes(q);
  });
  const loading = list.isPending;

  const totals = {
    pending: allRows.filter((o) => o.status === 'PENDING_PAYMENT' || o.status === 'PENDING_APPROVAL').length,
    toShip: allRows.filter((o) => o.status === 'PAID' || o.status === 'PROCESSING' || o.status === 'OUT_FOR_DELIVERY').length,
    delivered: allRows.filter((o) => o.status === 'DELIVERED').length,
    revenue: allRows.filter((o) => PAID.includes(o.status)).reduce((sum, o) => sum + o.totalKobo, 0),
  };

  const exportCSV = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const header = 'Order,Customer,Phone,Total (NGN),Status,Date\n';
    const body = rows
      .map((o) => [o.orderNumber, o.customer.name ?? '', o.customer.phoneNumber ?? '', (o.totalKobo / 100).toFixed(2), orderBadge(o.status).label, new Date(o.createdAt).toLocaleDateString('en-NG')].map(esc).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([header + body], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `venddly_orders_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!orderId) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && navigate(backTo);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [orderId, backTo, navigate]);

  return (
    <div>
      {/* Header */}
      <div className="page-header animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Orders</h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>Track payment, stock reservation, and fulfilment status.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.625rem' }}>
          <button className="btn-ghost" onClick={() => void Promise.all([list.refetch(), all.refetch()])}>
            <RefreshCw size={13} style={{ animation: list.isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
            Refresh
          </button>
          <button className="btn-ghost" onClick={exportCSV} disabled={rows.length === 0}>
            <Download size={13} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid animate-fade-up-1" style={{ marginBottom: '1.25rem' }}>
        {[
          { label: 'Awaiting payment', value: totals.pending, Icon: Clock3, color: '#d97706', bg: 'rgba(245,158,11,0.1)' },
          { label: 'Paid, to deliver', value: totals.toShip, Icon: CreditCard, color: '#16a34a', bg: 'rgba(22,163,74,0.1)' },
          { label: 'Delivered', value: totals.delivered, Icon: PackageCheck, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
          { label: 'Paid revenue', value: formatNairaFromKobo(totals.revenue), Icon: ShoppingBag, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className="stat-card-icon" style={{ background: s.bg }}>
              <s.Icon size={17} color={s.color} />
            </div>
            <div className="stat-card-value mono">{all.isPending ? '...' : s.value}</div>
            <div className="stat-card-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <section className="card animate-fade-up-2" style={{ padding: '1rem', marginBottom: '1.25rem' }}>
        <div className="catalog-toolbar">
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
            <input className="input" type="search" aria-label="Search orders" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by order number or customer..." style={{ paddingLeft: '2.5rem' }} />
          </div>
          <div className="filter-pills" role="group" aria-label="Filter orders">
            {ORDER_FILTERS.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter.id === f.id} onClick={() => filter.set(f.id)} className={filter.id === f.id ? 'filter-pill active' : 'filter-pill'}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <p style={{ margin: '0.75rem 0 0', fontSize: '0.8rem', color: 'var(--text-2)' }}>
          {loading ? 'Loading orders…' : `${rows.length} ${rows.length === 1 ? 'order' : 'orders'} in this view.`}
        </p>
      </section>

      {/* Table list */}
      <div className="card animate-fade-up-3" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '2rem 1.5rem', display: 'grid', gap: '0.75rem' }} aria-busy>
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 54, borderRadius: 8 }} />)}
          </div>
        ) : list.isError ? (
          <div className="empty-state">
            <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.25rem', color: 'var(--text-2)' }}>
              {typeof navigator !== 'undefined' && !navigator.onLine ? 'You are offline' : 'Could not load orders'}
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: '0 0 0.75rem' }}>Your orders are safe. Try again in a moment.</p>
            <button className="btn-secondary btn-sm" onClick={() => void list.refetch()}>Try again</button>
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><ShoppingBag size={22} color="var(--text-3)" /></div>
            {filter.id === 'all' && !query ? (
              <>
                <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.25rem', color: 'var(--text-2)' }}>No orders yet</p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: '0 0 0.75rem' }}>Orders from your WhatsApp chats show up here.</p>
                <Link to="/app/inbox" className="btn-primary btn-sm" style={{ textDecoration: 'none' }}>Open Inbox</Link>
              </>
            ) : (
              <>
                <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.25rem', color: 'var(--text-2)' }}>No orders match this view</p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: 0 }}>Try another status filter or search term.</p>
              </>
            )}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => {
                  const s = statusStyle[o.status];
                  const b = orderBadge(o.status);
                  return (
                    <tr key={o.id} className={orderId === o.id ? 'vd-row-active' : undefined}>
                      <td>
                        <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 800 }}>#{o.orderNumber}</span>
                        <p style={{ margin: '0.15rem 0 0', color: 'var(--text-3)', fontSize: '0.74rem' }}>{new Date(o.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</p>
                      </td>
                      <td style={{ fontWeight: 700 }}>{customerLabel(o)}</td>
                      <td>
                        <span className="mono" style={{ fontWeight: 800 }}>{formatNairaFromKobo(o.totalKobo)}</span>
                      </td>
                      <td>
                        <span className="badge" style={{ background: s.bg, color: s.color }}>
                          <s.Icon size={12} />
                          {b.label}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-2)', fontSize: '0.8rem' }}>{paymentText(o.status)}</td>
                      <td>
                        <Link to={`/app/orders/${o.id}${filter.qs}`} className="btn-ghost" style={{ padding: '0.45rem 0.7rem', textDecoration: 'none' }}>
                          <Eye size={13} />
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order detail drawer slide-over */}
      {orderId && (
        <div className="vd-drawer-overlay" onClick={(e) => e.target === e.currentTarget && navigate(backTo)}>
          <div className="card-raised vd-drawer" role="dialog" aria-modal="true" aria-label="Order details">
            <OrderDetailView id={orderId} backTo={backTo} />
          </div>
        </div>
      )}
    </div>
  );
}
