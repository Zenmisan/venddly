import { createApiClient, type FetchLike } from './client';
import { appStatus } from '../state/appStatus';
import { apiUrl } from './baseUrl';

/**
 * VITE_API_MODE=mock (default) serves contract-shaped data in the browser while apps/api is built.
 * VITE_API_MODE=live talks to apps/api through the Vite proxy (/api -> :4000),
 * or to VITE_API_BASE_URL when the API lives on another origin (see ./baseUrl).
 */
export const API_MODE: 'mock' | 'live' = import.meta.env.VITE_API_MODE === 'live' ? 'live' : 'mock';

let activeStoreId: string | null = null;

export function setActiveStoreId(storeId: string | null): void {
  activeStoreId = storeId;
}

// Sample data loads on first use, so live builds never download it.
let mockFetch: Promise<FetchLike> | undefined;
const lazyMockFetch: FetchLike = (input, init) => (mockFetch ??= import('./mock').then((m) => m.createMockFetch()))
  .then((f) => f(input, init));

export const api = createApiClient({
  fetchImpl: API_MODE === 'mock' ? lazyMockFetch : undefined,
  baseUrl: API_MODE === 'live' ? apiUrl('/api/v1') : undefined,
  getStoreId: () => activeStoreId,
  onError: (e) => appStatus.report(e),
});
