import type { StoreRole } from '@venddly/shared';
import { Inbox } from 'lucide-react';
import { MIcon, type MaterialIcon } from '../components/icons/material';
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
  /** Material Symbols (Material 3, rounded), founder decision 2026-12-08. */
  icon: MaterialIcon;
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

const home = item('home', '/app', MIcon.home, ALL);
const inbox = item('inbox', '/app/inbox', MIcon.inbox, ['OWNER', 'SALES_REP']);
const orders = item('orders', '/app/orders', MIcon.orders, ['OWNER', 'SALES_REP']);
const catalog = item('catalog', '/app/catalog', MIcon.catalog, ['OWNER', 'INVENTORY_MANAGER']);
const customers = item('customers', '/app/customers', MIcon.customers, ['OWNER', 'SALES_REP']);
const money = item('money', '/app/money', MIcon.money, ['OWNER']);
const insights = item('insights', '/app/insights', MIcon.insights, ['OWNER']);
const plan = item('plan', '/app/plan', MIcon.plan, ['OWNER']);
const ai = item('ai', '/app/ai', MIcon.ai, ['OWNER']);
const settings = item('settings', '/app/settings', MIcon.settings, ['OWNER']);
const guide = item('guide', '/app/guide', MIcon.guide, ALL);

/** Desktop sidebar, VendorMind's three groups: "Store", "Setup" and the footer "Wallet". */
export const SIDEBAR_STORE_ITEMS: readonly NavItem[] = [home, insights, catalog, orders, inbox, customers];
export const SIDEBAR_SETUP_ITEMS: readonly NavItem[] = [ai, settings, guide];
export const SIDEBAR_WALLET_ITEMS: readonly NavItem[] = [money, plan];
/** Every sidebar destination, for breadcrumbs and tests. */
export const SIDEBAR_ITEMS: readonly NavItem[] = [...SIDEBAR_STORE_ITEMS, ...SIDEBAR_SETUP_ITEMS, ...SIDEBAR_WALLET_ITEMS];
/** Kept for older callers; everything now lives in the three groups above. */
export const SIDEBAR_MORE_ITEMS: readonly NavItem[] = [];

export const MORE_ITEMS: readonly NavItem[] = [customers, money, plan, ai, insights, settings, guide];

const more: NavItem = { id: 'more', label: copy.nav.more, path: '/app/more', icon: MIcon.more, roles: ALL };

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
