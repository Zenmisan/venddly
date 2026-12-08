import type {
  AiGuardrailsInput,
  AiReviewItemDto,
  ConsentLogItemDto,
  AiRuleDto,
  BusinessHoursInput,
  DeliveryZoneDto,
  GreetingAndChatModeInput,
  NotificationPreferencesInput,
  StoreRole,
  StoreSettingsResponse,
} from '@venddly/shared';
import type { ApiClient } from './client';

const store = (id: string) => `/stores/${encodeURIComponent(id)}`;

export interface TeamMember {
  id: string;
  userId: string;
  email: string;
  name: string | null;
  role: StoreRole;
  acceptedAt: string | null;
}

export type ConsentRecord = ConsentLogItemDto;
export type ReplyReview = AiReviewItemDto;

export const settingsKeys = {
  all: (storeId: string) => ['settings', storeId] as const,
  settings: (storeId: string) => ['settings', storeId, 'main'] as const,
  zones: (storeId: string) => ['settings', storeId, 'zones'] as const,
  rules: (storeId: string) => ['settings', storeId, 'rules'] as const,
  team: (storeId: string) => ['settings', storeId, 'team'] as const,
  consents: (storeId: string) => ['settings', storeId, 'consents'] as const,
  reviews: (storeId: string) => ['settings', storeId, 'reviews'] as const,
};

export const getSettings = (api: ApiClient, storeId: string) => api.get<StoreSettingsResponse>(`${store(storeId)}/settings`);
export const updateProfile = (api: ApiClient, storeId: string, body: { name?: string; category?: string; description?: string; aiName?: string; aiTone?: string }) =>
  api.patch<{ store: unknown }>(`${store(storeId)}/profile`, body);
export const updateGreeting = (api: ApiClient, storeId: string, body: GreetingAndChatModeInput) => api.patch<{ store: unknown }>(`${store(storeId)}/greeting`, body);
export const updateHours = (api: ApiClient, storeId: string, body: BusinessHoursInput) => api.patch<{ businessHours: BusinessHoursInput }>(`${store(storeId)}/hours`, body);
export const updateGuardrails = (api: ApiClient, storeId: string, body: AiGuardrailsInput) => api.patch<{ guardrails: AiGuardrailsInput }>(`${store(storeId)}/guardrails`, body);
export const updateNotifications = (api: ApiClient, storeId: string, body: NotificationPreferencesInput) =>
  api.patch<{ preferences: NotificationPreferencesInput }>(`${store(storeId)}/notification-preferences`, body);
export const setLive = (api: ApiClient, storeId: string, body: { isLive: boolean; acceptedGoLiveConsent?: true }) => api.post<{ isLive: boolean }>(`${store(storeId)}/go-live`, body);

export const listZones = (api: ApiClient, storeId: string) => api.get<{ items: DeliveryZoneDto[] }>(`${store(storeId)}/delivery-zones`);
export const createZone = (api: ApiClient, storeId: string, body: { name: string; feeKobo: number; estimatedTimeText?: string; pickupAvailable?: boolean }) =>
  api.post<{ zone: DeliveryZoneDto }>(`${store(storeId)}/delivery-zones`, body);
export const updateZone = (api: ApiClient, storeId: string, zoneId: string, body: { name?: string; feeKobo?: number; estimatedTimeText?: string; pickupAvailable?: boolean }) =>
  api.patch<{ zone: DeliveryZoneDto }>(`${store(storeId)}/delivery-zones/${encodeURIComponent(zoneId)}`, body);
export const deleteZone = (api: ApiClient, storeId: string, zoneId: string) => api.delete<{ ok: true }>(`${store(storeId)}/delivery-zones/${encodeURIComponent(zoneId)}`);

export const listRules = (api: ApiClient, storeId: string) => api.get<{ items: AiRuleDto[] }>(`${store(storeId)}/ai-rules`);
export const createRule = (api: ApiClient, storeId: string, body: { triggerTopic: string; instruction: string; sourceMessageId?: string }) =>
  api.post<{ rule: AiRuleDto }>(`${store(storeId)}/ai-rules`, body);
export const deleteRule = (api: ApiClient, storeId: string, ruleId: string) => api.delete<{ ok: true }>(`${store(storeId)}/ai-rules/${encodeURIComponent(ruleId)}`);

export const listTeam = (api: ApiClient, storeId: string) => api.get<{ members: TeamMember[] }>(`${store(storeId)}/team`);
export const inviteMember = (api: ApiClient, storeId: string, body: { email: string; role: Exclude<StoreRole, 'OWNER'> }) =>
  api.post<{ inviteId: string }>(`${store(storeId)}/team/invite`, body);

export const updateMember = (api: ApiClient, storeId: string, memberId: string, role: Exclude<StoreRole, 'OWNER'>) =>
  api.patch<{ member: TeamMember }>(`${store(storeId)}/team/${encodeURIComponent(memberId)}`, { role });
export const removeMember = (api: ApiClient, storeId: string, memberId: string) => api.delete<{ ok: true }>(`${store(storeId)}/team/${encodeURIComponent(memberId)}`);

export const listConsents = (api: ApiClient, storeId: string) => api.get<{ items: ConsentRecord[] }>(`${store(storeId)}/consents`);
export const listReviews = (api: ApiClient, storeId: string) => api.get<{ items: ReplyReview[] }>(`${store(storeId)}/ai/reviews`);
export const resolveReview = (api: ApiClient, storeId: string, id: string, body: { verdict: 'OK' | 'WRONG'; correctAnswer?: string }) =>
  api.post<{ ok: true; verdict: 'OK' | 'WRONG'; aiRuleId?: string }>(`${store(storeId)}/ai/reviews/${encodeURIComponent(id)}`, body);
export const requestDataExport = (api: ApiClient) => api.post<{ requestId: string }>('/me/data-export', {});
export const requestAccountDeletion = (api: ApiClient) => api.post<{ requestId: string }>('/me/deletion-request', {});
