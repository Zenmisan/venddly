import type { StoreRole } from '@venddly/shared';
import type { ApiClient } from './client';

/** Requested in api_requests #23. The invite email links to /invite/:inviteId. */
export const acceptInvite = (api: ApiClient, inviteId: string) =>
  api.post<{ storeId: string; storeName: string; role: StoreRole }>(`/invites/${encodeURIComponent(inviteId)}/accept`, {});
