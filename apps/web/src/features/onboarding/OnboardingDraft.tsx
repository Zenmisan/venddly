import type { AiTone, WhatYouSellOption } from '@venddly/shared';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';

/**
 * Answers collected during onboarding, kept in sessionStorage so a refresh does not lose them.
 * In live mode Create account signs up with Neon Auth and Store profile creates the store; the
 * other steps still save only here until their screens are wired. The password is never stored.
 */
export interface DraftProduct {
  name: string;
  priceKobo: number;
}


export type { AiTone };
export type SellType = WhatYouSellOption;

export interface OnboardingDraft {
  /** Set once the store exists on the server (live mode). */
  storeId: string | null;
  /** Optional email tips (Legal Pack Part 8). Not sent anywhere yet: no API field (api_requests #16). */
  marketingOptIn: boolean;
  name: string;
  email: string;
  phone: string;
  storeName: string;
  aiName: string;
  sells: SellType;
  deliveryAreas: string;
  whatsappLinked: boolean;
  contactsSynced: boolean;
  products: DraftProduct[];
  tone: AiTone;
  bankCode: string;
  accountNumber: string;
  accountName: string;
}

export const EMPTY_DRAFT: OnboardingDraft = {
  storeId: null,
  marketingOptIn: false,
  name: '',
  email: '',
  phone: '',
  storeName: '',
  aiName: '',
  sells: 'Products',
  deliveryAreas: '',
  whatsappLinked: false,
  contactsSynced: false,
  products: [],
  tone: 'Friendly',
  bankCode: '',
  accountNumber: '',
  accountName: '',
};

const KEY = 'venddly.onboarding';

function load(): OnboardingDraft {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? { ...EMPTY_DRAFT, ...(JSON.parse(raw) as Partial<OnboardingDraft>) } : EMPTY_DRAFT;
  } catch {
    return EMPTY_DRAFT;
  }
}

interface DraftContextValue {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
}

const DraftContext = createContext<DraftContextValue | null>(null);

export function OnboardingDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState(load);
  const update = useCallback((patch: Partial<OnboardingDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.sessionStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Works without persistence.
      }
      return next;
    });
  }, []);
  const value = useMemo(() => ({ draft, update }), [draft, update]);
  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
}

export function useOnboardingDraft(): DraftContextValue {
  const ctx = useContext(DraftContext);
  if (!ctx) throw new Error('useOnboardingDraft must be used inside OnboardingDraftProvider');
  return ctx;
}
