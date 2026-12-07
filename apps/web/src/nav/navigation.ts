import type { StoreRole } from '@venddly/shared';
import { BarChart3, BookOpen, CreditCard, Inbox, type LucideIcon, SlidersHorizontal, Sparkles, Users, Wallet } from 'lucide-react';
import { CatalogIcon, HomeIcon, type IconComponent, InboxIcon as ChatIcon, MoreIcon, OrdersIcon } from '../components/icons/TabIcons';
import { copy } from '../copy/en';

export type NavId =
  | 'home'
  | 'inbox'
  | 'orders'
  | 'catalog'
  | 'customers'
  | 'money'
  | 'plan'
  | 'ai'
  | 'insights'
  | 'settings'
  | 'guide'
  | 'more';

export interface NavItem {
  id: NavId;
  label: string;
  path: string;
  /** Figma tab icons for the five phone tabs; Lucide for the rest. */
  icon: LucideIcon | IconComponent;
  /** Roles that can open this area (UI/UX Plan, "Roles inside the merchant app"). */
  roles: readonly StoreRole[];
}

const ALL: readonly StoreRole[] = ['OWNER', 'SALES_REP', 'INVENTORY_MANAGER'];

const item = (id: Exclude<NavId, 'more'>, path: string, icon: NavItem['icon'], roles: readonly StoreRole[]): NavItem => ({
  id,
  label: copy.nav[id],
  path,
  icon,
  roles,
});

const home = item('home', '/app', HomeIcon, ALL);
const inbox = item('inbox', '/app/inbox', ChatIcon, ['OWNER', 'SALES_REP']);
const orders = item('orders', '/app/orders', OrdersIcon, ['OWNER', 'SALES_REP']);
const catalog = item('catalog', '/app/catalog', CatalogIcon, ['OWNER', 'INVENTORY_MANAGER']);
const customers = item('customers', '/app/customers', Users, ['OWNER', 'SALES_REP']);
const money = item('money', '/app/money', Wallet, ['OWNER']);
const insights = item('insights', '/app/insights', BarChart3, ['OWNER']);
const plan = item('plan', '/app/plan', CreditCard, ['OWNER']);
const ai = item('ai', '/app/ai', Sparkles, ['OWNER']);
const settings = item('settings', '/app/settings', SlidersHorizontal, ['OWNER']);
const guide = item('guide', '/app/guide', BookOpen, ALL);

/** Desktop sidebar "Workspace" group, as in Figma "Venddly Web · Home" (27:1640). */
export const SIDEBAR_ITEMS: readonly NavItem[] = [home, inbox, orders, catalog, plan, ai, settings];

/** Areas from the UI/UX plan that the Figma sidebar does not list; kept reachable under "More". */
export const SIDEBAR_MORE_ITEMS: readonly NavItem[] = [customers, money, insights, guide];

export const MORE_ITEMS: readonly NavItem[] = [customers, money, plan, ai, insights, settings, guide];

const more: NavItem = { id: 'more', label: copy.nav.more, path: '/app/more', icon: MoreIcon, roles: ALL };

export const PHONE_TABS: readonly NavItem[] = [home, inbox, orders, catalog, more];

export function visibleNavItems(items: readonly NavItem[], role: StoreRole): NavItem[] {
  return items.filter((i) => i.roles.includes(role));
}

/** Inbox icon used for handoff alert badges outside the nav. */
export const InboxIcon = Inbox;

/** Breadcrumb label for the desktop top bar ("Merchant workspace / Home"). */
export function sectionLabel(pathname: string): string {
  const all = [...SIDEBAR_ITEMS, ...SIDEBAR_MORE_ITEMS];
  const match = all
    .filter((i) => (i.path === '/app' ? pathname === '/app' || pathname === '/app/' : pathname.startsWith(i.path)))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (match) return match.label;
  if (pathname.startsWith('/app/more')) return copy.nav.more;
  if (pathname.startsWith('/app/notifications')) return 'Notifications';
  return copy.nav.home;
}
