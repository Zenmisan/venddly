import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { safeStorage } from '../lib/storage';
import { DESIGN_COLORS, type ThemeMode } from './designTokens';

const STORAGE_KEY = 'venddly.theme';
const LIGHT_QUERY = '(prefers-color-scheme: light)';
const listeners = new Set<() => void>();

function readTheme(): ThemeMode {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function setTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', DESIGN_COLORS[mode].bgPage);
  for (const l of listeners) l();
}

/** The merchant picked a theme: remember it, so it wins over the device setting from now on. */
export function applyTheme(mode: ThemeMode): void {
  safeStorage.set(STORAGE_KEY, mode);
  setTheme(mode);
}

function hasSavedChoice(): boolean {
  const saved = safeStorage.get(STORAGE_KEY);
  return saved === 'light' || saved === 'dark';
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Theme follows the device setting (dark if unknown) until the merchant picks one.
 * index.html applies the same rule before first paint.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => 'dark' as const);

  useEffect(() => {
    const media = window.matchMedia?.(LIGHT_QUERY);
    if (!media) return;
    const onChange = () => {
      if (!hasSavedChoice()) setTheme(media.matches ? 'light' : 'dark');
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => applyTheme(readTheme() === 'dark' ? 'light' : 'dark'), []);
  return { theme, toggle };
}
