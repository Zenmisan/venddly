import type { WhatsAppStatusResponse } from '@venddly/shared';
import type { ApiClient } from './client';

/** WhatsApp and protected chats (docs/API_CONTRACT.md section 4). */
export interface IgnoredContactRow {
  id: string;
  displayName: string | null;
  phoneNumber: string | null;
  whatsappLid: string | null;
  source: string;
  createdAt: string;
}
export interface SyncedContactRow {
  id: string;
  displayName: string | null;
  phoneNumber: string | null;
  whatsappLid: string | null;
  isIgnored: boolean;
}

const base = (storeId: string) => `/stores/${encodeURIComponent(storeId)}`;

export const whatsappKeys = {
  status: (storeId: string) => ['whatsapp', storeId, 'status'] as const,
  ignore: (storeId: string, q: string) => ['whatsapp', storeId, 'ignore', q] as const,
  synced: (storeId: string, q: string) => ['whatsapp', storeId, 'synced', q] as const,
  all: (storeId: string) => ['whatsapp', storeId] as const,
};

const qs = (q: string) => (q ? `?q=${encodeURIComponent(q)}` : '');
export const getWhatsAppStatus = (api: ApiClient, storeId: string) => api.get<WhatsAppStatusResponse>(`${base(storeId)}/whatsapp/status`);
export const resetWhatsApp = (api: ApiClient, storeId: string) => api.post<{ ok: true }>(`${base(storeId)}/whatsapp/reset`, {});
export const listIgnored = (api: ApiClient, storeId: string, q = '') => api.get<{ items: IgnoredContactRow[] }>(`${base(storeId)}/ignore-list${qs(q)}`);
export const listSynced = (api: ApiClient, storeId: string, q = '') => api.get<{ items: SyncedContactRow[] }>(`${base(storeId)}/contacts/synced${qs(q)}`);
export const removeIgnored = (api: ApiClient, storeId: string, id: string) => api.delete<{ ok: true }>(`${base(storeId)}/ignore-list/${encodeURIComponent(id)}`);
