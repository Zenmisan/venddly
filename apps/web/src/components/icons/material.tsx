import { Icon, type IconifyIcon } from '@iconify/react';
import type { CSSProperties } from 'react';
import autoAwesome from '@iconify-icons/material-symbols/auto-awesome-outline-rounded';
import barChart from '@iconify-icons/material-symbols/bar-chart-4-bars-rounded';
import creditCard from '@iconify-icons/material-symbols/credit-card-outline-rounded';
import darkMode from '@iconify-icons/material-symbols/dark-mode-outline-rounded';
import forum from '@iconify-icons/material-symbols/forum-outline-rounded';
import group from '@iconify-icons/material-symbols/group-outline-rounded';
import home from '@iconify-icons/material-symbols/home-outline-rounded';
import inventory from '@iconify-icons/material-symbols/inventory-2-outline-rounded';
import lightMode from '@iconify-icons/material-symbols/light-mode-outline-rounded';
import logout from '@iconify-icons/material-symbols/logout-rounded';
import menuBook from '@iconify-icons/material-symbols/menu-book-outline-rounded';
import moreHoriz from '@iconify-icons/material-symbols/more-horiz';
import settings from '@iconify-icons/material-symbols/settings-outline-rounded';
import shoppingBag from '@iconify-icons/material-symbols/shopping-bag-outline-rounded';
import wallet from '@iconify-icons/material-symbols/account-balance-wallet-outline-rounded';

/**
 * Material Symbols (Material 3, rounded) for navigation and feature icons (founder 2026-12-08).
 * Lucide stays for small inline action icons. Each export has the same call shape as a Lucide
 * icon (className, size, aria-hidden; strokeWidth is ignored) so nav items can use either.
 */
export interface MaterialIconProps {
  className?: string;
  size?: number | string;
  style?: CSSProperties;
  color?: string;
  strokeWidth?: number | string;
  'aria-hidden'?: boolean | 'true' | 'false';
}
export type MaterialIcon = (props: MaterialIconProps) => React.JSX.Element;

export function material(data: IconifyIcon): MaterialIcon {
  return function MaterialSymbol({ strokeWidth: _ignored, size, ...props }: MaterialIconProps) {
    return <Icon icon={data} width={size ?? '1.25em'} height={size ?? '1.25em'} {...props} />;
  };
}

export const MIcon = {
  home: material(home),
  inbox: material(forum),
  orders: material(shoppingBag),
  catalog: material(inventory),
  customers: material(group),
  money: material(wallet),
  insights: material(barChart),
  plan: material(creditCard),
  ai: material(autoAwesome),
  settings: material(settings),
  guide: material(menuBook),
  more: material(moreHoriz),
  lightMode: material(lightMode),
  darkMode: material(darkMode),
  logout: material(logout),
} as const;
