import { useCallback, useSyncExternalStore } from 'react';
import { safeStorage } from '../lib/storage';
import { DESIGN_COLORS, type ThemeMode } from './designTokens';

const STORAGE_KEY = 'venddly.theme';
const listeners = new Set<() => void>();

function readTheme(): ThemeMode {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/** The merchant picked a theme: apply it and remember it. */
export function applyTheme(mode: ThemeMode): void {
  safeStorage.set(STORAGE_KEY, mode);
  document.documentElement.dataset.theme = mode;
  // VendorMind's stylesheet keys its dark-only overrides off html.dark.
  document.documentElement.classList.toggle('dark', mode === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', DESIGN_COLORS[mode].bgPage);
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Dark by default; light only when the merchant switches to it (the device setting is ignored).
 * index.html applies a saved choice before first paint.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'dark' as const);
  const toggle = useCallback(() => applyTheme(readTheme() === 'dark' ? 'light' : 'dark'), []);
  return { theme, toggle };
}
