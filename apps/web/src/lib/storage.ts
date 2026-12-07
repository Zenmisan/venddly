/**
 * localStorage can throw (private mode, blocked site data). Only used for per-device
 * conveniences like the theme or last active store, never for data that must persist.
 */
export const safeStorage = {
  get(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore: the app works without persistence.
    }
  },
};
