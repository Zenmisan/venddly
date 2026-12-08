import type { ConversationDetailResponse, MessageDto } from '@venddly/shared';
import type { ConversationListItem } from '../features/inbox/inboxModel';
import type { ApiClient } from './client';

/** Inbox endpoints (docs/API_CONTRACT.md section 6). */
export type ConversationDetail = ConversationDetailResponse;

const base = (storeId: string) => `/stores/${encodeURIComponent(storeId)}`;

export const listConversations = (api: ApiClient, storeId: string, filter: string, q: string) =>
  api.get<{ items: ConversationListItem[]; nextCursor: string | null }>(
    `${base(storeId)}/conversations?filter=${encodeURIComponent(filter)}${q ? `&q=${encodeURIComponent(q)}` : ''}`,
  );

export const getConversation = (api: ApiClient, storeId: string, id: string) =>
  api.get<ConversationDetail>(`${base(storeId)}/conversations/${encodeURIComponent(id)}`);

export const sendMessage = (api: ApiClient, storeId: string, id: string, content: string) =>
  api.post<{ message: MessageDto }>(`${base(storeId)}/conversations/${encodeURIComponent(id)}/messages`, { content });

export const setTakeover = (api: ApiClient, storeId: string, id: string, action: 'TAKEOVER' | 'RESUME_AI') =>
  api.post<{ state: string; aiPausedUntil: string | null }>(`${base(storeId)}/conversations/${encodeURIComponent(id)}/takeover`, { action });

export const markPersonal = (api: ApiClient, storeId: string, id: string) =>
  api.post<{ ok: true }>(`${base(storeId)}/conversations/${encodeURIComponent(id)}/mark-personal`);

export const addToIgnoreList = (api: ApiClient, storeId: string, contact: { phoneNumber: string; displayName?: string; whatsappLid?: string }) =>
  api.post<unknown>(`${base(storeId)}/ignore-list`, { contacts: [contact] });

export const inboxKeys = {
  all: (storeId: string) => ['inbox', storeId] as const,
  list: (storeId: string, filter: string, q: string) => ['inbox', storeId, 'list', filter, q] as const,
  detail: (storeId: string, id: string) => ['inbox', storeId, 'detail', id] as const,
};
