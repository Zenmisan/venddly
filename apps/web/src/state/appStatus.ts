import { useSyncExternalStore } from 'react';
import { ApiError } from '../api/client';

/** App-wide states from Figma "States" (16:2239): signed out (session expired) and maintenance. */
export type AppStatus = 'ok' | 'signed-out' | 'maintenance';

export function classifyApiError(e: ApiError): Exclude<AppStatus, 'ok'> | null {
  if (e.status === 401) return 'signed-out';
  if (e.status === 503) return 'maintenance';
  return null;
}

let current: AppStatus = 'ok';
const listeners = new Set<() => void>();
const set = (s: AppStatus) => {
  current = s;
  for (const l of listeners) l();
};

export const appStatus = {
  get: () => current,
  /** Called by the API client on every error. The first serious state wins until reset. */
  report: (e: ApiError) => {
    const s = classifyApiError(e);
    if (s && current === 'ok') set(s);
  },
  reset: () => set('ok'),
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export const useAppStatus = () => useSyncExternalStore(appStatus.subscribe, appStatus.get, appStatus.get);
