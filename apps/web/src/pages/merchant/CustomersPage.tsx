import { useQuery } from '@tanstack/react-query';
import { formatNairaFromKobo } from '@venddly/shared';
import { Ban, Eye, MessageCircle, RefreshCw, Search, ShieldCheck, ShoppingBag, UserPlus, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../api';
import { customerKeys, getCustomer, listCustomers } from '../../api/customers';
import { formatPhone } from '../../features/inbox/ConversationThread';
import { orderBadge } from '../../features/orders/ordersModel';
import { useActiveStore } from '../../state/StoreContext';
import { statusStyle } from './OrdersPage';

const WEEK = 7 * 86_400_000;
const PAID = new Set(['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED']);
const initials = (name: string | null) => (name ?? '?').trim().slice(0, 1).toUpperCase();
const shortDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }) : '');

/**
 * Customers "/app/customers" (Venddly only, designed as VendorMind would): Orders.tsx layout with stats,
 * a search toolbar, a table, and a detail drawer at /app/customers/:customerId.
 */
export function CustomersPage() {
  const { store } = useActiveStore();
  const { customerId } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const q = query.trim();
  const list = useQuery({ queryKey: customerKeys.list(store.id, q), queryFn: () => listCustomers(api, store.id, q) });
  const items = list.data?.items ?? [];
  const all = useQuery({ queryKey: customerKeys.list(store.id, ''), queryFn: () => listCustomers(api, store.id, '') });
  const everyone = all.data?.items ?? [];
  const newThisWeek = everyone.filter((c) => Date.now() - Date.parse(c.createdAt) < WEEK).length;
  const optedOut = everyone.filter((c) => c.optedOut).length;

  useEffect(() => {
    if (!customerId) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && navigate('/app/customers');
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [customerId, navigate]);

  return (
    <div>
      <div className="page-header animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>Customers</h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>Everyone who has messaged your store on WhatsApp.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.625rem', flexWrap: 'wrap' }}>
          <button className="btn-ghost" onClick={() => void Promise.all([list.refetch(), all.refetch()])} disabled={list.isFetching}>
            <RefreshCw size={13} style={{ animation: list.isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
            Refresh
          </button>
          <Link to="/app/settings/protected-chats" className="btn-ghost" style={{ textDecoration: 'none' }}>
            <ShieldCheck size={13} />
            Protected chats
          </Link>
        </div>
      </div>

      <div className="stat-grid animate-fade-up-1" style={{ marginBottom: '1.25rem' }}>
        {[
          { label: 'Customers', value: everyone.length, Icon: Users, color: '#818CF8', bg: 'rgba(99,102,241,0.1)' },
          { label: 'New this week', value: newThisWeek, Icon: UserPlus, color: '#16a34a', bg: 'rgba(22,163,74,0.1)' },
          { label: 'Opted out', value: optedOut, Icon: Ban, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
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

      <section className="card animate-fade-up-2" style={{ padding: '1rem', marginBottom: '1.25rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input className="input" type="search" aria-label="Search customers" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or phone..." style={{ paddingLeft: '2.5rem' }} />
        </div>
      </section>

      <div className="animate-fade-up-3">
        {list.isPending ? (
          <div className="card" style={{ padding: '2rem 1.5rem', display: 'grid', gap: '0.75rem' }} aria-busy>
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 44, borderRadius: 8 }} />)}
          </div>
        ) : list.isError ? (
          <div className="card empty-state">
            <p style={{ fontWeight: 800, margin: '0 0 0.5rem', color: 'var(--text-2)' }}>We could not load your customers.</p>
            <button className="btn-secondary btn-sm" onClick={() => void list.refetch()}>Try again</button>
          </div>
        ) : items.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-icon"><Users size={22} color="var(--text-3)" /></div>
            <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.25rem', color: 'var(--text-2)' }}>{q ? 'No customers match this search' : 'No customers yet'}</p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: 0 }}>{q ? 'Try another name or phone number.' : 'Customers appear here after they message your WhatsApp number.'}</p>
          </div>
        ) : (
          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Tags</th>
                    <th>First message</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id} className={c.id === customerId ? 'vd-row-active' : undefined}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <span className="vd-avatar" aria-hidden>{initials(c.name)}</span>
                          <span>
                            <span style={{ display: 'block', fontWeight: 700 }}>{c.name ?? 'No name'}</span>
                            <span className="mono" style={{ display: 'block', fontSize: '0.74rem', color: 'var(--text-3)' }}>{c.phoneNumber ? formatPhone(c.phoneNumber) : 'Hidden number'}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        {c.tags.length ? (
                          <span style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {c.tags.map((t) => (
                              <span key={t} className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8' }}>{t}</span>
                            ))}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-3)' }}>-</span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-3)' }}>{shortDate(c.createdAt)}</td>
                      <td>
                        {c.optedOut ? (
                          <span className="badge" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>Opted out</span>
                        ) : (
                          <span className="badge" style={{ background: 'rgba(22,163,74,0.1)', color: '#16a34a' }}>Active</span>
                        )}
                      </td>
                      <td>
                        <Link to={`/app/customers/${c.id}`} className="btn-ghost" style={{ padding: '0.4rem 0.7rem', textDecoration: 'none' }} aria-label={`View ${c.name ?? 'customer'}`}>
                          <Eye size={13} /> View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {customerId && (
        <div className="vd-drawer-overlay" onClick={(e) => e.target === e.currentTarget && navigate('/app/customers')}>
          <div className="card-raised vd-drawer" role="dialog" aria-modal="true" aria-label="Customer details">
            <CustomerDetail id={customerId} />
          </div>
        </div>
      )}
    </div>
  );
}

function CustomerDetail({ id }: { id: string }) {
  const { store } = useActiveStore();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: customerKeys.detail(store.id, id), queryFn: () => getCustomer(api, store.id, id) });
  const label = { fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)', margin: '0 0 0.6rem' } as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', padding: '1.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>Customer</h2>
        <Link to="/app/customers" className="btn-ghost" style={{ padding: '0.35rem' }} aria-label="Close">
          <X size={16} />
        </Link>
      </div>
      {isPending ? (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {[60, 120, 120].map((h, i) => <div key={i} className="skeleton" style={{ height: h, borderRadius: 12 }} />)}
        </div>
      ) : isError || !data ? (
        <div className="card empty-state">
          <p style={{ fontWeight: 800, margin: '0 0 0.5rem', color: 'var(--text-2)' }}>We could not load this customer.</p>
          <button className="btn-secondary btn-sm" onClick={() => void refetch()}>Try again</button>
        </div>
      ) : (
        (() => {
          const { customer: c, orders, recentConversations } = data;
          const paid = orders.filter((o) => PAID.has(o.status));
          const spent = paid.reduce((s, o) => s + o.totalKobo, 0);
          const chat = recentConversations[0];
          return (
            <>
              <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <span className="vd-avatar" style={{ width: 44, height: 44, fontSize: '1.1rem' }} aria-hidden>{initials(c.name)}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 800, fontSize: '1rem' }}>{c.name ?? 'No name'}</p>
                  <p className="mono" style={{ margin: '0.15rem 0 0', fontSize: '0.78rem', color: 'var(--text-3)' }}>{c.phoneNumber ? formatPhone(c.phoneNumber) : 'Hidden number'}</p>
                </div>
                {c.optedOut && <span className="badge" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>Opted out</span>}
              </div>

              <div className="stat-grid vd-stat-grid-2">
                <div className="stat-card">
                  <div className="stat-card-value mono" style={{ fontSize: '1.3rem' }}>{formatNairaFromKobo(spent)}</div>
                  <div className="stat-card-label">Paid total</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-value mono" style={{ fontSize: '1.3rem' }}>{orders.length}</div>
                  <div className="stat-card-label">{orders.length === 1 ? 'Order' : 'Orders'}</div>
                </div>
              </div>

              {chat && (
                <Link to={`/app/inbox/${chat.id}`} className="btn-primary" style={{ justifyContent: 'center', textDecoration: 'none' }}>
                  <MessageCircle size={15} /> Open chat
                </Link>
              )}

              <div>
                <p style={label}>Orders</p>
                {orders.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-3)' }}>No orders yet.</p>
                ) : (
                  <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    {orders.map((o, i) => {
                      const st = statusStyle[o.status];
                      return (
                        <Link key={o.id} to={`/app/orders/${o.id}`} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.8rem 1rem', borderTop: i ? '1px solid var(--border-subtle)' : 'none', textDecoration: 'none', color: 'inherit' }}>
                          <ShoppingBag size={15} color="var(--text-3)" />
                          <span style={{ flex: 1 }}>
                            <span className="mono" style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem' }}>#{o.orderNumber}</span>
                            <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-3)' }}>{shortDate(o.createdAt)}</span>
                          </span>
                          <span className="mono" style={{ fontWeight: 800, fontSize: '0.85rem' }}>{formatNairaFromKobo(o.totalKobo)}</span>
                          <span className="badge" style={{ background: st.bg, color: st.color }}>{orderBadge(o.status).label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              {(c.tags.length > 0 || c.notes) && (
                <div>
                  <p style={label}>Notes</p>
                  <div className="card" style={{ padding: '1rem' }}>
                    {c.tags.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: c.notes ? '0.6rem' : 0 }}>
                        {c.tags.map((t) => (
                          <span key={t} className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8' }}>{t}</span>
                        ))}
                      </div>
                    )}
                    {c.notes && <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-2)', lineHeight: 1.6 }}>{c.notes}</p>}
                  </div>
                </div>
              )}

              <p style={{ margin: 0, fontSize: '0.74rem', color: 'var(--text-3)' }}>First messaged {shortDate(c.createdAt)}.</p>
            </>
          );
        })()
      )}
    </div>
  );
}
