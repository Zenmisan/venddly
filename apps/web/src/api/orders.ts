import type { DisputeDto, OrderDetailResponse, OrderItemDto, OrderStatus, OrderSummary, RefundDto } from '@venddly/shared';
import type { ApiClient } from './client';

/** Order routes (docs/API_CONTRACT.md section 7). */
export type OrderDetail = OrderDetailResponse;
export type OrderRow = OrderSummary;
export type OrderItemRow = OrderItemDto;
export type RefundRow = RefundDto;
export type DisputeRow = DisputeDto;

const base = (storeId: string) => `/stores/${encodeURIComponent(storeId)}/orders`;

export const orderKeys = {
  all: (storeId: string) => ['orders', storeId] as const,
  list: (storeId: string, filter = 'all') => ['orders', storeId, 'list', filter] as const,
  detail: (storeId: string, id: string) => ['orders', storeId, 'detail', id] as const,
};

export const listOrders = (api: ApiClient, storeId: string, statuses: OrderStatus[] | null = null) =>
  api.get<{ items: OrderRow[]; nextCursor: string | null }>(`${base(storeId)}?limit=50${statuses ? `&status=${statuses.join(',')}` : ''}`);
export const getOrder = (api: ApiClient, storeId: string, id: string) => api.get<OrderDetail>(`${base(storeId)}/${encodeURIComponent(id)}`);
export const setOrderStatus = (api: ApiClient, storeId: string, id: string, status: Extract<OrderStatus, 'PROCESSING' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELED'>) =>
  api.patch<{ order: OrderRow }>(`${base(storeId)}/${encodeURIComponent(id)}/status`, { status });
export const refundOrder = (api: ApiClient, storeId: string, id: string, body: { amountKobo?: number; reason: string; restockItems: boolean }) =>
  api.post<{ refund: RefundRow; isPostPayout: boolean; debtCreatedKobo: number }>(`${base(storeId)}/${encodeURIComponent(id)}/refund`, body);
export const decideOverLimit = (api: ApiClient, storeId: string, id: string, action: OverLimitAction) =>
  api.post<{ order: OrderRow; paymentLinks?: string[]; limitRaiseRequested?: true }>(`${base(storeId)}/${encodeURIComponent(id)}/approve-cap`, { action });
export const resendPaymentLink = (api: ApiClient, storeId: string, id: string) =>
  api.post<{ ok: true; sentAt: string; paymentLink: string }>(`${base(storeId)}/${encodeURIComponent(id)}/resend-payment-link`, {});
export const sendDisputeEvidence = (api: ApiClient, storeId: string, disputeId: string, body: { evidenceUrls: string[]; note?: string }) =>
  api.post<{ dispute: DisputeRow }>(`/stores/${encodeURIComponent(storeId)}/disputes/${encodeURIComponent(disputeId)}/evidence`, body);

export type OverLimitAction = 'SPLIT_PAYMENT' | 'CANCEL' | 'REQUEST_HIGHER_LIMIT';
const dispute = (storeId: string, id: string) => `/stores/${encodeURIComponent(storeId)}/disputes/${encodeURIComponent(id)}`;
export const disputeUploadUrl = (api: ApiClient, storeId: string, disputeId: string, contentType: string, sizeBytes: number) =>
  api.post<{ uploadUrl: string; publicUrl: string }>(`${dispute(storeId, disputeId)}/upload-url`, { contentType, sizeBytes });
export const acceptDispute = (api: ApiClient, storeId: string, disputeId: string) =>
  api.post<{ dispute: DisputeDto; debtCreatedKobo: number }>(`${dispute(storeId, disputeId)}/accept`, {});
