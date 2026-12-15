import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { StoreRole } from '@venddly/shared';
import { Link, NavLink, Outlet, useMatches, useNavigate } from 'react-router';
import { api } from '../api';
import { getStatusStrip, queryKeys } from '../api/endpoints';
import markUrl from '../assets/logo-mark.webp';
import { signOut } from '../auth/authClient';
import { MIcon } from '../components/icons/material';
import { OfflineBanner } from '../components/states/StateScreen';
import { NotificationBell } from '../features/notifications/NotificationBell';
import { copy } from '../copy/en';
import { planChipLabel } from '../features/money/moneyModel';
import { deriveStatusStrip } from '../features/status/deriveStatusStrip';
import { GlobalBanner, StatusStrip } from '../features/status/StatusStrip';
import { cn } from '../lib/cn';
import { type NavItem, PHONE_TABS, SIDEBAR_SETUP_ITEMS, SIDEBAR_STORE_ITEMS, SIDEBAR_WALLET_ITEMS, visibleNavItems } from '../nav/navigation';
import { useActiveStore } from '../state/StoreContext';
import { useTheme } from '../theme/useTheme';

function useStripData() {
  const { store } = useActiveStore();
  const { data } = useQuery({ queryKey: queryKeys.statusStrip(store.id), queryFn: () => getStatusStrip(api, store.id) });
  return data;
}

function CountBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span aria-label={`${count} chats need you`} className={cn('vd-count', className)}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

/** VendorMind's `sidebar-link` (components/Sidebar.tsx), with Venddly's routes. */
function SidebarLink({ item, handoffs }: { item: NavItem; handoffs: number }) {
  return (
    <NavLink to={item.path} end={item.path === '/app'} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
      <item.icon size={18} aria-hidden />
      <span style={{ flex: 1 }}>{item.label}</span>
      {item.id === 'inbox' && <CountBadge count={handoffs} />}
    </NavLink>
  );
}

export function useSignOut() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await signOut();
    qc.clear();
    navigate('/login', { replace: true });
  };
}

/** Desktop sidebar: VendorMind's Sidebar.tsx markup (Store, Setup, Wallet footer), rebranded. */
function Sidebar({ role, handoffs }: { role: StoreRole; handoffs: number }) {
  const { store } = useActiveStore();
  const { theme, toggle } = useTheme();
  const handleSignOut = useSignOut();
  const groups: [string, NavItem[]][] = [
    ['Store', visibleNavItems(SIDEBAR_STORE_ITEMS, role)],
    ['Setup', visibleNavItems(SIDEBAR_SETUP_ITEMS, role)],
  ];
  const wallet = visibleNavItems(SIDEBAR_WALLET_ITEMS, role);
  return (
    <aside className="sidebar vd-sidebar">
      <div className="sidebar-logo">
        <img src={markUrl} alt="Venddly logo" style={{ width: 34, height: 22, objectFit: 'contain' }} />
        <span className="sidebar-logo-text">Venddly</span>
      </div>

      <nav className="sidebar-nav" aria-label="Main">
        {groups.map(([label, items]) =>
          items.length === 0 ? null : (
            <div key={label} style={{ display: 'contents' }}>
              <span className="sidebar-section-label">{label}</span>
              {items.map((item) => (
                <SidebarLink key={item.id} item={item} handoffs={handoffs} />
              ))}
            </div>
          ),
        )}
      </nav>

      <div className="sidebar-footer">
        {wallet.length > 0 && <span className="sidebar-section-label">Wallet</span>}
        {wallet.map((item) => (
          <SidebarLink key={item.id} item={item} handoffs={handoffs} />
        ))}
        <Link to="/app/settings/account" className="sidebar-link" aria-label={`Your account: ${store.name}, ${copy.roles[store.role]}`}>
          <span className="vd-avatar" aria-hidden>{store.name.slice(0, 1).toUpperCase()}</span>
          <span style={{ minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{store.name}</span>
        </Link>
        <button type="button" className="sidebar-link vd-sidebar-button" onClick={toggle}>
          {theme === 'dark' ? <MIcon.lightMode size={18} aria-hidden /> : <MIcon.darkMode size={18} aria-hidden />}
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        <button type="button" className="sidebar-link vd-sidebar-button" onClick={() => void handleSignOut()}>
          <MIcon.logout size={18} aria-hidden />
          Sign out
        </button>
      </div>
    </aside>
  );
}

/** Desktop status row: WhatsApp, AI and plan state as VendorMind badges, plus notifications. */
function DesktopTopBar() {
  const strip = useStripData();
  const view = strip ? deriveStatusStrip(strip) : null;
  return (
    <div className="vd-topbar">
      {view && (
        <>
          <Link to="/app/settings/whatsapp" className="badge" style={{ ...badgeTone[view.state], textDecoration: 'none' }}>
            <span className="vd-dot" style={{ background: badgeTone[view.state].color }} aria-hidden />
            {view.whatsapp.label}
          </Link>
          {view.ai.tone !== 'ok' && view.state !== 'disconnected' && (
            <span className="badge" style={badgeTone.paused}>{view.ai.label}</span>
          )}
          <span className="badge mono" style={{ background: 'var(--surface-raised)', color: 'var(--text-2)' }}>{view.usage.label}</span>
          <span className="badge" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8' }}>{planChipLabel(strip!)}</span>
        </>
      )}
      <NotificationBell />
    </div>
  );
}

const badgeTone = {
  connected: { background: 'rgba(22,163,74,0.1)', color: '#16a34a' },
  disconnected: { background: 'rgba(239,68,68,0.1)', color: '#ef4444' },
  paused: { background: 'rgba(245,158,11,0.1)', color: '#d97706' },
} as const;

/** Phone navigation: Venddly's five bottom tabs in VendorMind's sidebar colours. */
function BottomTabs({ items, handoffs }: { items: NavItem[]; handoffs: number }) {
  return (
    <nav aria-label="Main" className="vd-tabbar">
      {items.map((item) => (
        <NavLink key={item.id} to={item.path} end={item.path === '/app'} className={({ isActive }) => `vd-tab${isActive ? ' active' : ''}`}>
          <item.icon size={22} aria-hidden />
          {item.label}
          {item.id === 'inbox' && <CountBadge count={handoffs} className="vd-tab-count" />}
        </NavLink>
      ))}
    </nav>
  );
}

export function MerchantLayout() {
  const { role } = useActiveStore();
  const strip = useStripData();
  const handoffs = strip?.pendingHandoffs ?? 0;
  const tabs = visibleNavItems(PHONE_TABS, role);
  // Chat screens take the whole phone screen (Figma "Chat · You're replying"): no app header or tabs.
  const matches = useMatches();
  const phoneFullScreen = matches.some((m) => (m.handle as { phoneFullScreen?: boolean } | undefined)?.phoneFullScreen);
  // Full-bleed pages (VendorMind's Conversations): no padding, fill the window height.
  const bleed = matches.some((m) => (m.handle as { bleed?: boolean } | undefined)?.bleed);

  return (
    <div className="vd-app">
      <Sidebar role={role} handoffs={handoffs} />
      <div className={cn('flex min-w-0 flex-1 flex-col', bleed && 'vd-col-bleed')}>
        {/* Phone header: logo, plan, notifications, then the status strip. */}
        <header className={cn('vd-phone-header', phoneFullScreen && 'vd-phone-header-off')}>
          <div className="flex items-center gap-2 px-4 py-3">
            <span className="flex flex-1 items-center gap-2">
              <img src={markUrl} alt="" style={{ width: 30, height: 20, objectFit: 'contain' }} />
              <span className="sidebar-logo-text">Venddly</span>
            </span>
            {strip && <span className="badge" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8' }}>{planChipLabel(strip)}</span>}
            <NotificationBell />
          </div>
          <StatusStrip />
        </header>
        <DesktopTopBar />
        <main className={cn('vd-main flex w-full flex-1 flex-col gap-4 lg:gap-6', phoneFullScreen && 'vd-main-full', bleed && 'vd-main-bleed')}>
          {!phoneFullScreen ? <GlobalBanner /> : <div className="max-lg:hidden"><GlobalBanner /></div>}
          <div className={phoneFullScreen ? 'max-lg:px-4 max-lg:pt-3 empty:hidden' : 'empty:hidden'}>
            <OfflineBanner />
          </div>
          <Outlet />
        </main>
      </div>
      {!phoneFullScreen && <BottomTabs items={tabs} handoffs={handoffs} />}
    </div>
  );
}
