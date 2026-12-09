import { AlertTriangle, Bell, CheckCheck, CreditCard, MessageCircle, Package, ShoppingBag, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { DetailHeader } from '../../components/vm/DetailHeader';
import { groupByDay, notificationLink } from '../../features/notifications/notificationModel';
import { useNotifications, useReadAll } from '../../features/notifications/useNotifications';

const ICON: Record<string, typeof Bell> = {
  HANDOFF: MessageCircle,
  REFUND_REQUEST: MessageCircle,
  NEW_ORDER: ShoppingBag,
  ORDER_PAID: ShoppingBag,
  ORDER_APPROVAL: ShoppingBag,
  DISPUTE: AlertTriangle,
  LOW_STOCK: Package,
  CREDIT_EXPIRY: CreditCard,
  SUBSCRIPTION_RENEWAL: CreditCard,
  WHATSAPP_DISCONNECTED: WifiOff,
};

const time = (iso: string) => {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 24 * 60) return `${Math.round(mins / 60)} h ago`;
  return new Date(iso).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
};

const TONE: Record<string, string> = {
  HANDOFF: '#8b5cf6',
  REFUND_REQUEST: '#8b5cf6',
  NEW_ORDER: '#3b82f6',
  ORDER_PAID: '#16a34a',
  ORDER_APPROVAL: '#d97706',
  DISPUTE: '#ef4444',
  LOW_STOCK: '#d97706',
  CREDIT_EXPIRY: '#14b8a6',
  SUBSCRIPTION_RENEWAL: '#14b8a6',
  WHATSAPP_DISCONNECTED: '#ef4444',
};

/** Notification center "/app/notifications": GET /notifications, POST /notifications/read-all, in VendorMind's activity-feed style. */
export function NotificationCenterPage() {
  const { data, isPending, isError, refetch } = useNotifications();
  const readAll = useReadAll();
  const unread = data?.unreadCount ?? 0;
  return (
    <div style={{ maxWidth: 760 }}>
      <DetailHeader
        back="/app"
        backLabel="Home"
        title="Notifications"
        sub={isPending ? ' ' : unread ? `${unread} unread` : 'You are all caught up.'}
        action={
          unread > 0 ? (
            <button type="button" className="btn-ghost" disabled={readAll.isPending} onClick={() => readAll.mutate()}>
              <CheckCheck size={14} /> Mark all read
            </button>
          ) : undefined
        }
      />
      {isPending ? (
        <div className="card" style={{ padding: '1.25rem', display: 'grid', gap: '0.75rem' }} aria-busy>
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 56, borderRadius: 10 }} />)}
        </div>
      ) : isError ? (
        <div className="card empty-state">
          <p style={{ fontWeight: 800, margin: '0 0 0.5rem', color: 'var(--text-2)' }}>We could not load your notifications.</p>
          <button className="btn-secondary btn-sm" onClick={() => void refetch()}>Try again</button>
        </div>
      ) : !data.items.length ? (
        <div className="card empty-state">
          <div className="empty-state-icon"><Bell size={22} color="var(--text-3)" /></div>
          <p style={{ fontWeight: 800, fontSize: '0.95rem', margin: '0 0 0.25rem', color: 'var(--text-2)' }}>No notifications yet</p>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: 0 }}>New orders, chats that need you, and stock and credit warnings show up here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {groupByDay(data.items).map((g, gi) => (
            <section key={g.label} className={`animate-fade-up-${Math.min(gi + 1, 3)}`}>
              <h2 style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)', margin: '0 0 0.6rem' }}>{g.label}</h2>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {g.items.map((n, i) => {
                  const Icon = ICON[n.type] ?? Bell;
                  const c = TONE[n.type] ?? '#818CF8';
                  const to = notificationLink(n.type, n.dataJson);
                  const inner = (
                    <>
                      <span style={{ width: 38, height: 38, borderRadius: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: n.readAt ? 'var(--surface-raised)' : `color-mix(in srgb, ${c} 12%, transparent)` }}>
                        <Icon size={17} color={n.readAt ? 'var(--text-3)' : c} aria-hidden />
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: '0.88rem', fontWeight: n.readAt ? 600 : 800, color: n.readAt ? 'var(--text-2)' : 'var(--text)' }}>{n.title}</span>
                        <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-2)', marginTop: 2 }}>{n.body}</span>
                      </span>
                      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-3)' }}>{time(n.createdAt)}</span>
                        {!n.readAt && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366F1' }} aria-label="Unread" />}
                      </span>
                    </>
                  );
                  const style = { display: 'flex', alignItems: 'flex-start', gap: '0.85rem', padding: '0.95rem 1.1rem', borderTop: i ? '1px solid var(--border-subtle)' : 'none', textDecoration: 'none', color: 'inherit' } as const;
                  return to ? (
                    <Link key={n.id} to={to} className="vd-notif-row" style={style}>
                      {inner}
                    </Link>
                  ) : (
                    <div key={n.id} style={style}>
                      {inner}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
