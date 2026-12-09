/**
 * VITE_API_BASE_URL points a live build at an API on another origin (e.g. https://api.example.com).
 * Unset (dev, or a host that proxies /api) keeps every call relative to the page's own origin.
 */
const RAW = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';

export const API_BASE = RAW.replace(/\/+$/, '');

/** Absolute URL for an API path ("/api/v1/..."), or the path itself when no base is set. */
export const apiUrl = (path: string): string => `${API_BASE}${path}`;

/** WebSocket URL for an API path: wss:// when the base is https, else follows the page's protocol. */
export function wsUrl(path: string): string {
  if (API_BASE) return `${API_BASE.replace(/^http/, 'ws')}${path}`;
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${proto}://${window.location.host}${path}`;
}
