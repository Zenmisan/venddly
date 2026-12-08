import { useQuery } from '@tanstack/react-query';
import { formatNairaFromKobo, type HomeResponse, type NeedsYouItem, type SetupChecklistItem } from '@venddly/shared';
import { AlertTriangle, ArrowRight, CheckCircle2, MessageSquare, Package, RefreshCw, ShoppingBag, TrendingUp, Users, Wallet, Wifi, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../api';
import { getHome, getStatusStrip, queryKeys } from '../../api/endpoints';
import { barPercents, isAllZero } from '../../components/charts/chartModel';
import { STATE_ICONS, StateScreen } from '../../components/states/StateScreen';
import { Button } from '../../components/ui/Button';
import { AIAdvisorCard } from '../../components/vm/AIAdvisorCard';
import { useActiveStore } from '../../state/StoreContext';

function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function needsYouLink(item: NeedsYouItem): string {
  switch (item.type) {
    case 'HANDOFF':
    case 'REFUND_REQUEST':
      return `/app/inbox/${item.entityId}`;
    case 'LOW_STOCK':
      return `/app/catalog/${item.entityId}`;
    case 'ORDER_APPROVAL':
      return `/app/orders/${item.entityId}`;
    case 'DISPUTE':
      return '/app/money';
  }
}

const NEEDS_YOU_LABEL: Record<NeedsYouItem['type'], string> = {
  HANDOFF: 'Customer wants you',
  REFUND_REQUEST: 'Refund request',
  LOW_STOCK: 'Low stock',
  ORDER_APPROVAL: 'Order to approve',
  DISPUTE: 'Payment dispute',
};

/** Where each setup step is done. */
const SETUP_TO: Record<string, { action: string; to: string }> = {
  whatsapp: { action: 'Link WhatsApp', to: '/app/settings/whatsapp' },
  products: { action: 'Add products', to: '/app/catalog/new' },
  payout: { action: 'Add bank account', to: '/app/settings/payout' },
  'ignore-list': { action: 'Protect personal chats', to: '/app/settings/protected-chats' },
  'go-live': { action: 'Go live', to: '/onboarding/go-live' },
};
const setupStep = (i: SetupChecklistItem) => SETUP_TO[i.id] ?? { action: i.label, to: '/app/settings' };

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayLabel = (iso: string) => WEEKDAY[new Date(`${iso}T12:00:00`).getDay()] ?? '';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || 'C';

function outcomeTag(stateLabel: string) {
  const s = stateLabel.toLowerCase();
  if (s.includes('paid')) return { bg: 'rgba(22,163,74,0.1)', color: '#16a34a' };
  if (s.includes('you') || s.includes('handoff') || s.includes('waiting')) return { bg: 'rgba(245,158,11,0.1)', color: '#d97706' };
  return { bg: 'rgba(99,102,241,0.1)', color: '#6366f1' };
}

/** "Revenue this week" card from VendorMind's Dashboard, fed by Home's salesLast7Days. */
function RevenueWeekCard({ home }: { home: HomeResponse }) {
  const navigate = useNavigate();
  const days = home.salesLast7Days;
  const values = days.map((d) => d.salesKobo);
  const empty = days.length === 0 || isAllZero(values);
  const pct = barPercents(values);
  const total = values.reduce((a, b) => a + b, 0);
  const best = empty ? null : days[values.indexOf(Math.max(...values))];
  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>Sales this week</h2>
        <button className="btn-ghost" onClick={() => navigate('/app/insights')} style={{ padding: '0.3rem 0.7rem', fontSize: '0.74rem' }}>
          View all <ArrowRight size={11} />
        </button>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: 90, marginBottom: '0.75rem' }} role="img" aria-label={`Sales for the last 7 days, total ${formatNairaFromKobo(total)}`}>
        {(days.length ? days : Array.from({ length: 7 }, () => null)).map((d, i, arr) => {
          const today = i === arr.length - 1;
          const h = empty ? 12 : Math.max(4, Math.round(((pct[i] ?? 0) / 100) * 72));
          return (
            <div key={d?.date ?? i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div
                title={d ? `${dayLabel(d.date)}: ${formatNairaFromKobo(d.salesKobo)}` : undefined}
                style={{
                  width: '100%',
                  height: h,
                  borderRadius: '4px 4px 0 0',
                  background: empty ? 'transparent' : today ? 'var(--brand)' : 'rgba(22,163,74,0.2)',
                  border: empty ? '1px dashed var(--border)' : 'none',
                  transition: 'height 0.3s',
                }}
              />
              <span style={{ fontSize: '0.65rem', color: today ? 'var(--brand)' : 'var(--text-3)', fontWeight: today ? 700 : 400 }}>
                {today ? 'Today' : d ? dayLabel(d.date) : ''}
              </span>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--text-3)', flexWrap: 'wrap' }}>
        <span>
          Total: <span className="mono" style={{ color: 'var(--text-2)', fontWeight: 700 }}>{formatNairaFromKobo(total)}</span>
        </span>
        {best ? <span style={{ color: '#16a34a' }}>Best day: {dayLabel(best.date)}</span> : <span>No paid orders yet this week</span>}
      </div>
    </div>
  );
}

/** "Conversion funnel" card from VendorMind's Dashboard, fed by Home's funnel7d. */
function FunnelCard({ home }: { home: HomeResponse }) {
  const f = home.funnel7d;
  const top = f?.conversations ?? 0;
  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 1rem' }}>Chat to paid, last 7 days</h2>
      {!f || top === 0 ? (
        <div style={{ textAlign: 'center', padding: '1.25rem 1rem', color: 'var(--text-3)' }}>
          <MessageSquare size={22} style={{ strokeWidth: 1.5, marginBottom: '0.5rem' }} />
          <p style={{ margin: 0, fontSize: '0.84rem', fontWeight: 600 }}>No customer chats yet</p>
          <p style={{ margin: '0.1rem 0 0', fontSize: '0.72rem' }}>Your funnel appears once customers message your AI.</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {[
              { label: 'Chats', count: f.conversations },
              { label: 'Carts', count: f.carts },
              { label: 'Checkouts', count: f.checkouts },
              { label: 'Paid', count: f.paid },
            ].map((step) => (
              <div key={step.label} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-3)', width: 72, flexShrink: 0 }}>{step.label}</span>
                <div style={{ flex: 1, background: 'var(--border-subtle)', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.round((step.count / top) * 100)}%`, height: '100%', background: 'var(--brand)', borderRadius: 4, transition: 'width 0.5s' }} />
                </div>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-2)', fontWeight: 700, width: 28, textAlign: 'right' }}>{step.count}</span>
              </div>
            ))}
          </div>
          <p style={{ margin: '0.75rem 0 0', fontSize: '0.74rem', color: 'var(--text-3)' }}>
            Conversion rate: <span style={{ color: '#16a34a', fontWeight: 700 }}>{Math.round((f.paid / top) * 100)}%</span>
          </p>
        </>
      )}
    </div>
  );
}

function AlertRow({ tone, title, sub, action }: { tone: 'danger' | 'warning'; title: string; sub?: string; action?: React.ReactNode }) {
  const c = tone === 'danger' ? { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)', icon: '#ef4444' } : { bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', icon: '#d97706' };
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', padding: '0.7rem', background: c.bg, border: `1px solid ${c.border}`, borderRadius: 8 }}>
      <AlertTriangle size={15} color={c.icon} style={{ flexShrink: 0, marginTop: 1 }} />
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700 }}>{title}</p>
        {sub && <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-3)' }}>{sub}</p>}
      </div>
      {action && <div style={{ marginLeft: 'auto', flexShrink: 0 }}>{action}</div>}
    </div>
  );
}

const smallBtn = { padding: '0.25rem 0.65rem', fontSize: '0.72rem', height: 'auto', textDecoration: 'none' } as const;

/** Home "/app": VendorMind's Dashboard.tsx (Store overview) with Venddly's Home data. */
export function HomePage() {
  const { me, store, role } = useActiveStore();
  const navigate = useNavigate();
  const { data, isPending, isError, isFetching, refetch, dataUpdatedAt } = useQuery({ queryKey: queryKeys.home(store.id), queryFn: () => getHome(api, store.id) });
  const { data: strip } = useQuery({ queryKey: queryKeys.statusStrip(store.id), queryFn: () => getStatusStrip(api, store.id) });
  const [manualRefresh, setManualRefresh] = useState(false);
  const firstName = me.user.name?.split(' ')[0];

  if (isError && !data) {
    return (
      <StateScreen
        icon={STATE_ICONS.error}
        title="Something went wrong"
        body="We could not load your store overview. Check your connection and try again."
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      />
    );
  }

  const waConnected = strip?.whatsappStatus === 'CONNECTED';
  const refresh = async () => {
    setManualRefresh(true);
    await refetch();
    setManualRefresh(false);
  };

  const credits =
    strip === undefined
      ? { value: '-', sub: '', low: false }
      : strip.usagePercent === null
        ? { value: strip.creditsRemaining.toLocaleString('en-NG'), sub: strip.creditsRemaining < 20 ? 'Top up soon' : 'Credits left', low: strip.creditsRemaining < 20 }
        : { value: `${strip.usagePercent}%`, sub: strip.inHeadroom ? 'Using your extra allowance' : 'Of this month used', low: strip.usagePercent >= 90 };

  const change = data?.todaySalesChangePct ?? null;
  const stats = [
    { label: 'Sales today', value: data ? formatNairaFromKobo(data.todaySalesKobo) : '...', sub: change === null ? 'Paid orders today' : `${change >= 0 ? '+' : ''}${change}% vs yesterday`, Icon: TrendingUp, color: '#16a34a', bg: 'rgba(22,163,74,0.1)', to: '/app/orders' },
    { label: 'Orders today', value: data ? data.todayOrdersCount : '...', sub: 'Taken by your AI and team', Icon: ShoppingBag, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', to: '/app/orders' },
    { label: 'Needs you', value: data ? data.needsYou.length : '...', sub: `${strip?.pendingHandoffs ?? 0} chats waiting`, Icon: MessageSquare, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', to: '/app/inbox' },
    { label: 'AI usage', value: credits.value, sub: credits.sub, Icon: Wallet, color: credits.low ? '#ef4444' : '#14b8a6', bg: credits.low ? 'rgba(239,68,68,0.1)' : 'rgba(20,184,166,0.1)', to: '/app/plan' },
  ];

  const checklist = data?.setupChecklist ?? [];
  const todo = checklist.filter((i) => !i.done);

  return (
    <div>
      <div className="page-header animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          {strip &&
            (waConnected ? (
              <div className="badge" style={{ background: 'rgba(22,163,74,0.08)', color: '#16a34a', marginBottom: '0.65rem' }}>
                <Wifi size={13} />
                {strip.aiLive ? 'WhatsApp agent online' : 'WhatsApp linked, AI paused'}
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                <div className="badge" style={{ background: 'rgba(245,158,11,0.1)', color: '#d97706' }}>
                  <WifiOff size={13} />
                  WhatsApp agent offline
                </div>
                <Link className="btn-primary" to="/app/settings/whatsapp" style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem', height: 'auto', textDecoration: 'none' }}>
                  Reconnect
                </Link>
              </div>
            ))}
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>
            {greeting()}
            {firstName ? `, ${firstName}` : ''}
          </h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>
            Store overview · Last updated {dataUpdatedAt ? new Date(dataUpdatedAt).toLocaleTimeString() : '...'}
          </p>
        </div>
        <button className="btn-ghost" onClick={() => void refresh()} disabled={isFetching} style={{ marginTop: '0.25rem' }}>
          <RefreshCw size={13} style={{ animation: isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </div>

      {/* AI Business Advisor card */}
      {data && <AIAdvisorCard storeId={store.id} home={data} canAsk={role === 'OWNER'} refreshing={manualRefresh} onRefresh={() => void refresh()} />}

      <div className="stat-grid animate-fade-up-1" style={{ marginBottom: '1.5rem' }}>
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="stat-card" style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="stat-card-icon" style={{ background: s.bg }}>
              <s.Icon size={17} color={s.color} />
            </div>
            <div className="stat-card-value mono">{s.value}</div>
            <div className="stat-card-label">{s.label}</div>
            <div className="stat-card-sub">{s.sub}</div>
          </Link>
        ))}
      </div>

      {/* Sales chart + funnel row */}
      {data && (
        <div className="responsive-two-col animate-fade-up-2" style={{ gap: '1.25rem', marginBottom: '1.25rem' }}>
          <RevenueWeekCard home={data} />
          <FunnelCard home={data} />
        </div>
      )}

      {/* Recent conversations + alerts */}
      <div className="dashboard-grid animate-fade-up-3">
        <section className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>Recent conversations</h2>
            <button className="btn-ghost" onClick={() => navigate('/app/inbox')} style={{ padding: '0.3rem 0.7rem', fontSize: '0.74rem' }}>
              View all <ArrowRight size={11} />
            </button>
          </div>
          {isPending || !data ? (
            <div style={{ display: 'grid', gap: '0.5rem' }} aria-busy>
              <div className="skeleton" style={{ height: 52 }} />
              <div className="skeleton" style={{ height: 52 }} />
              <div className="skeleton" style={{ height: 52 }} />
            </div>
          ) : data.recentChats.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-3)' }}>
              <Users size={24} style={{ strokeWidth: 1.5, marginBottom: '0.5rem' }} />
              <p style={{ margin: 0, fontSize: '0.84rem', fontWeight: 600 }}>No conversations yet</p>
              <p style={{ margin: '0.1rem 0 0', fontSize: '0.72rem' }}>Customers will appear here when they message your agent.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {data.recentChats.map((c) => {
                const tag = outcomeTag(c.stateLabel);
                return (
                  <Link
                    key={c.conversationId}
                    to={`/app/inbox/${c.conversationId}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0.75rem', background: 'var(--bg)', borderRadius: 8, textDecoration: 'none', color: 'inherit' }}
                  >
                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: tag.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: tag.color, flexShrink: 0 }}>
                      {initials(c.customerName)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: '0.84rem', fontWeight: 700, color: 'var(--text)' }}>{c.customerName}</p>
                      <p style={{ margin: 0, fontSize: '0.72rem', color: 'var(--text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.lastMessagePreview || c.stateLabel}
                        {c.orderTotalKobo !== null ? ` · ${formatNairaFromKobo(c.orderTotalKobo)}` : ''}
                      </p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem', flexShrink: 0 }}>
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-3)' }}>{new Date(c.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <span className="badge" style={{ background: tag.bg, color: tag.color, fontSize: '0.68rem', padding: '2px 7px' }}>{c.stateLabel}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div className="card" style={{ padding: '1.25rem' }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 0.875rem' }}>Needs you</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {strip && !waConnected && (
                <AlertRow tone="warning" title="WhatsApp offline" sub="Agent not receiving messages" action={<Link className="btn-ghost" to="/app/settings/whatsapp" style={smallBtn}>Reconnect</Link>} />
              )}
              {credits.low && (
                <AlertRow tone="danger" title="AI allowance low" sub={credits.sub} action={<Link className="btn-primary" to="/app/plan" style={smallBtn}>Top up</Link>} />
              )}
              {data?.needsYou.map((item) => (
                <AlertRow
                  key={`${item.type}-${item.entityId}`}
                  tone={item.type === 'DISPUTE' || item.type === 'LOW_STOCK' ? 'danger' : 'warning'}
                  title={`${NEEDS_YOU_LABEL[item.type]}: ${item.title}`}
                  sub={item.detail}
                  action={<Link className="btn-ghost" to={needsYouLink(item)} style={smallBtn}>Open</Link>}
                />
              ))}
              {data && data.needsYou.length === 0 && waConnected && !credits.low && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.7rem', background: 'rgba(22,163,74,0.08)', border: '1px solid rgba(22,163,74,0.2)', borderRadius: 8 }}>
                  <Package size={15} color="#16a34a" />
                  <p style={{ margin: 0, fontSize: '0.82rem', color: '#16a34a', fontWeight: 600 }}>Nothing needs you. Your AI has every chat.</p>
                </div>
              )}
            </div>
          </div>

          {todo.length > 0 && (
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 0 0.875rem' }}>
                <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>Finish setting up</h2>
                <span className="badge mono" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8' }}>
                  {checklist.length - todo.length} of {checklist.length}
                </span>
              </div>
              {checklist.map((i) => {
                const step = setupStep(i);
                return i.done ? (
                  <div key={i.id} style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', padding: '0.55rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
                    <CheckCircle2 size={14} color="#16a34a" />
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-3)', fontWeight: 600, textDecoration: 'line-through' }}>{step.action}</span>
                  </div>
                ) : (
                  <Link key={i.id} to={step.to} style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', padding: '0.55rem 0', borderBottom: '1px solid var(--border-subtle)', textDecoration: 'none' }}>
                    <span style={{ width: 14, height: 14, borderRadius: '50%', border: '1.5px solid var(--text-3)', flexShrink: 0 }} aria-hidden />
                    <span style={{ fontSize: '0.82rem', color: 'var(--text-2)', fontWeight: 600 }}>{step.action}</span>
                    <ArrowRight size={12} color="var(--text-3)" style={{ marginLeft: 'auto' }} />
                  </Link>
                );
              })}
            </div>
          )}

          <div className="card" style={{ padding: '1.25rem' }}>
            <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 0.875rem' }}>Quick actions</h2>
            {[
              { Icon: Package, text: 'Update catalog', path: '/app/catalog' },
              { Icon: ShoppingBag, text: 'View all orders', path: '/app/orders' },
              { Icon: Wallet, text: 'Plan and credits', path: '/app/plan' },
            ].map(({ Icon, text, path }) => (
              <Link key={text} to={path} style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', padding: '0.55rem 0', borderBottom: '1px solid var(--border-subtle)', textDecoration: 'none' }}>
                <Icon size={14} color="var(--text-3)" />
                <span style={{ fontSize: '0.82rem', color: 'var(--text-2)', fontWeight: 600 }}>{text}</span>
                <ArrowRight size={12} color="var(--text-3)" style={{ marginLeft: 'auto' }} />
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
