import { useQuery } from '@tanstack/react-query';
import type { StoreRole } from '@venddly/shared';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { api, setActiveStoreId } from '../api';
import { ApiError } from '../api/client';
import { getMe, queryKeys } from '../api/endpoints';
import type { MeResponse, MeStore } from '../api/types';
import { safeStorage } from '../lib/storage';

const STORAGE_KEY = 'venddly.activeStore';
/** Open this store next time the app loads (used after accepting a team invite). */
export const rememberStore = (id: string) => safeStorage.set(STORAGE_KEY, id);

interface StoreContextValue {
  me: MeResponse;
  store: MeStore;
  role: StoreRole;
  switchStore: (storeId: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function useActiveStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useActiveStore must be used inside <ActiveStoreProvider>');
  return ctx;
}

interface ProviderProps {
  children: ReactNode;
  loading: ReactNode;
  /** Rendered when the user has no store yet (they go to onboarding). */
  noStore: ReactNode;
  /** Rendered when there is no valid session (they go to log in). */
  signedOut: ReactNode;
}

export function ActiveStoreProvider({ children, loading, noStore, signedOut }: ProviderProps) {
  const meQuery = useQuery({ queryKey: queryKeys.me, queryFn: () => getMe(api) });
  const [preferredId, setPreferredId] = useState<string | null>(() => safeStorage.get(STORAGE_KEY));

  const value = useMemo<StoreContextValue | null>(() => {
    const me = meQuery.data;
    if (!me || me.stores.length === 0) return null;
    const store = me.stores.find((s) => s.id === preferredId) ?? me.stores[0]!;
    return {
      me,
      store,
      role: store.role,
      switchStore: (id) => {
        safeStorage.set(STORAGE_KEY, id);
        setPreferredId(id);
      },
    };
  }, [meQuery.data, preferredId]);

  useEffect(() => {
    setActiveStoreId(value?.store.id ?? null);
  }, [value?.store.id]);

  if (meQuery.isPending) return <>{loading}</>;
  if (meQuery.isError) {
    if (meQuery.error instanceof ApiError && meQuery.error.status === 401) return <>{signedOut}</>;
    throw meQuery.error;
  }
  if (!value) return <>{noStore}</>;

  // Set synchronously too, so the first child queries already carry X-Store-Id.
  setActiveStoreId(value.store.id);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
