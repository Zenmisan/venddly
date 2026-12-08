import type { NotificationDto } from '@venddly/shared';
import type { ApiClient } from './client';

const store = (id: string) => `/stores/${encodeURIComponent(id)}`;
export const notificationKeys = { list: (storeId: string) => ['notifications', storeId] as const };
export const listNotifications = (api: ApiClient, storeId: string) =>
  api.get<{ items: NotificationDto[]; unreadCount: number; nextCursor: string | null }>(`${store(storeId)}/notifications`);
export const readAllNotifications = (api: ApiClient, storeId: string) => api.post<{ ok: true }>(`${store(storeId)}/notifications/read-all`, {});
