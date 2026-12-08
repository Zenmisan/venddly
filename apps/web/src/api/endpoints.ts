import type { ApiClient } from './client';
import type { OnboardingStepSlug } from '@venddly/shared';
import type { HomeResponse, MeResponse, PublicOrderResponse, StatusStripResponse } from './types';

/** Typed wrappers for docs/API_CONTRACT.md routes. Added per milestone as screens need them. */

export const getMe = (api: ApiClient) => api.get<MeResponse>('/me');
export const updateMe = (api: ApiClient, body: { name?: string; phoneNumber?: string; marketingOptIn?: boolean }) =>
  api.patch<{ user: MeResponse['user'] }>('/me', body);

export const getStatusStrip = (api: ApiClient, storeId: string) =>
  api.get<StatusStripResponse>(`/stores/${encodeURIComponent(storeId)}/status-strip`);

export const getHome = (api: ApiClient, storeId: string) =>
  api.get<HomeResponse>(`/stores/${encodeURIComponent(storeId)}/home`);

export const getPublicOrder = (api: ApiClient, trackingToken: string) =>
  api.get<PublicOrderResponse>(`/public/orders/${encodeURIComponent(trackingToken)}`);

/** POST /stores: creates the store with the caller as OWNER (shared storeProfileSchema). */
export const createStore = (api: ApiClient, body: { name: string; aiName?: string; aiTone?: string }) =>
  api.post<{ store: { id: string; name: string; slug: string } }>('/stores', body);

/** PATCH /stores/:id/onboarding: records how far setup got (1-based index of ONBOARDING_STEPS). */
export const saveOnboardingStep = (api: ApiClient, storeId: string, stepSlug: OnboardingStepSlug) =>
  api.patch<{ onboardingStep: number }>(`/stores/${encodeURIComponent(storeId)}/onboarding`, { stepSlug });

/** POST /consents: appends to the legal consent log (Legal Pack Part 8). One call per document. */
export const recordConsent = (
  api: ApiClient,
  body: { documentType: string; documentVersion: string; screenName: string; wordingShown: string; storeId?: string },
) => api.post<{ id: string; acceptedAtUtc: string }>('/consents', body);

export const queryKeys = {
  me: ['me'] as const,
  statusStrip: (storeId: string) => ['stores', storeId, 'status-strip'] as const,
  home: (storeId: string) => ['stores', storeId, 'home'] as const,
  publicOrder: (token: string) => ['public-order', token] as const,
};
