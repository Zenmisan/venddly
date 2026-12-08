import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, Outlet, useLocation, useMatches } from 'react-router';
import { api } from '../api';
import { getStatusStrip, queryKeys } from '../api/endpoints';
import { Logo } from '../components/brand/Logo';
import { OfflineBanner } from '../components/states/StateScreen';
import { ThemeToggle } from '../components/ThemeToggle';
import { Badge } from '../components/ui/Badge';
import { copy } from '../copy/en';
import { deriveStatusStrip } from '../features/status/deriveStatusStrip';
import { GlobalBanner, StatusStrip } from '../features/status/StatusStrip';
import { cn } from '../lib/cn';
import { type NavItem, PHONE_TABS, SIDEBAR_ITEMS, SIDEBAR_MORE_ITEMS, sectionLabel, visibleNavItems } from '../nav/navigation';
import { useActiveStore } from '../state/StoreContext';

function useStripData() {
  const { store } = useActiveStore();
  const { data } = useQuery({ queryKey: queryKeys.statusStrip(store.id), queryFn: () => getStatusStrip(api, store.id) });
  return data;
}

function CountBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} chats need you`}
      className={cn('type-caption min-w-5 rounded-full bg-danger px-1.5 text-center leading-5 text-fg-inverse', className)}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

function SidebarLink({ item, handoffs }: { item: NavItem; handoffs: number }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/app'}
      className={({ isActive }) =>
        cn(
          'type-label flex items-center gap-3 rounded-md p-3 transition',
          isActive ? 'bg-accent-subtle text-accent' : 'text-fg hover:bg-subtle',
        )
      }
    >
      <item.icon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden />
      <span className="flex-1 truncate">{item.label}</span>
      {item.id === 'inbox' && <CountBadge count={handoffs} />}
    </NavLink>
  );
}

/** Desktop "Workspace sidebar", Figma "Venddly Web · Home" (27:1607): 214 px. */
function Sidebar({ items, moreItems, handoffs }: { items: NavItem[]; moreItems: NavItem[]; handoffs: number }) {
  const { store } = useActiveStore();
  return (
    <aside className="sticky top-0 hidden h-dvh w-[214px] shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-surface px-4 py-6 lg:flex">
      <Logo size="sm" />
      <nav aria-label="Main" className="flex flex-col gap-1">
        <p className="type-caption uppercase text-fg-secondary">Workspace</p>
        {items.map((item) => (
          <SidebarLink key={item.id} item={item} handoffs={handoffs} />
        ))}
      </nav>
      {moreItems.length > 0 && (
        <nav aria-label="More" className="flex flex-col gap-1">
          <p className="type-caption uppercase text-fg-secondary">More</p>
          {moreItems.map((item) => (
            <SidebarLink key={item.id} item={item} handoffs={handoffs} />
          ))}
        </nav>
      )}
      <div className="flex-1" />
      <div className="flex items-center gap-2 rounded-lg border border-line bg-subtle p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="type-label truncate text-fg">{store.name}</p>
          <p className="type-caption text-fg-secondary">{copy.roles[store.role]}</p>
        </div>
        <ThemeToggle />
      </div>
    </aside>
  );
}

/** Desktop "Workspace top bar" (27:1609): breadcrumb, WhatsApp pill, plan badge. */
function DesktopTopBar() {
  const { pathname } = useLocation();
  const strip = useStripData();
  const view = strip ? deriveStatusStrip(strip) : null;
  return (
    <div className="hidden items-center gap-3 border-b border-line bg-surface px-6 py-4 lg:flex">
      <p className="type-label flex-1 text-fg-secondary">
        Merchant workspace <span aria-hidden className="px-2">/</span> {sectionLabel(pathname)}
      </p>
      {view && (
        <>
          {view.ai.tone !== 'ok' && view.state !== 'disconnected' && (
            <span className="type-caption rounded-full bg-warning-subtle px-3 py-1 text-warning">{view.ai.label}</span>
          )}
          <span className="type-caption whitespace-nowrap text-fg-secondary">{view.usage.label}</span>
          <Link
            to="/app/settings/whatsapp"
            className={cn('type-caption flex items-center gap-2 rounded-full px-3 py-1', pillStyle[view.state])}
          >
            <span className={cn('size-[7px] rounded-full', dotStyle[view.state])} aria-hidden />
            {view.whatsapp.label}
          </Link>
          <Badge>{copy.plans[strip!.planTier]}</Badge>
        </>
      )}
    </div>
  );
}

const pillStyle = { connected: 'bg-accent-subtle text-accent', disconnected: 'bg-danger-subtle text-danger', paused: 'bg-warning-subtle text-warning' } as const;
const dotStyle = { connected: 'bg-accent', disconnected: 'bg-danger', paused: 'bg-warning' } as const;

/** Phone app navigation, as on the Figma screens ("App navigation", node 27:2255). */
function BottomTabs({ items, handoffs }: { items: NavItem[]; handoffs: number }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t border-line bg-surface p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      {items.map((item) => (
        <NavLink
          key={item.id}
          to={item.path}
          end={item.path === '/app'}
          className={({ isActive }) =>
            cn(
              'type-caption relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-md py-2',
              isActive ? 'bg-accent-subtle text-accent' : 'text-fg-secondary',
            )
          }
        >
          <item.icon className="size-5" aria-hidden />
          {item.label}
          {item.id === 'inbox' && <CountBadge count={handoffs} className="absolute left-1/2 top-1 ml-2" />}
        </NavLink>
      ))}
    </nav>
  );
}

export function MerchantLayout() {
  const { role } = useActiveStore();
  const strip = useStripData();
  const handoffs = strip?.pendingHandoffs ?? 0;
  const sidebarItems = visibleNavItems(SIDEBAR_ITEMS, role);
  const tabs = visibleNavItems(PHONE_TABS, role);
  // Chat screens take the whole phone screen (Figma "Chat · You're replying"): no app header or tabs.
  const phoneFullScreen = useMatches().some((m) => (m.handle as { phoneFullScreen?: boolean } | undefined)?.phoneFullScreen);

  return (
    <div className="flex min-h-dvh">
      <Sidebar items={sidebarItems} moreItems={visibleNavItems(SIDEBAR_MORE_ITEMS, role)} handoffs={handoffs} />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* "App header" (node 27:2253): top bar plus status strip. */}
        <header className={cn('sticky top-0 z-10 bg-surface', phoneFullScreen && 'max-lg:hidden')}>
          <div className="flex items-center gap-2 px-4 py-3 lg:hidden">
            <Logo size="sm" className="flex-1" />
            {strip && <Badge>{copy.plans[strip.planTier]}</Badge>}
          </div>
          <div className="lg:hidden">
            <StatusStrip />
          </div>
          <DesktopTopBar />
        </header>
        <main
          className={cn(
            'mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 lg:gap-6 lg:p-6',
            phoneFullScreen ? 'max-lg:p-0' : 'px-4 pb-28 pt-5',
          )}
        >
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
