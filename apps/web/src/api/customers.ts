import type { ConversationState, CustomerSummary, OrderStatus } from '@venddly/shared';
import type { ApiClient } from './client';

/** Customers CRM: GET /stores/:id/customers?q=, GET /stores/:id/customers/:customerId (owner, sales rep). */
const base = (storeId: string) => `/stores/${encodeURIComponent(storeId)}/customers`;

export interface CustomerOrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalKobo: number;
  paidAt: string | null;
  createdAt: string;
}
export interface CustomerChatRow {
  id: string;
  state: ConversationState;
  lastMessageAt: string | null;
}
export interface CustomerDetailResponse {
  customer: CustomerSummary;
  orders: CustomerOrderRow[];
  recentConversations: CustomerChatRow[];
}

export const customerKeys = {
  list: (storeId: string, q: string) => ['customers', storeId, 'list', q] as const,
  detail: (storeId: string, id: string) => ['customers', storeId, 'detail', id] as const,
};

export const listCustomers = (api: ApiClient, storeId: string, q = '') =>
  api.get<{ items: CustomerSummary[]; nextCursor: string | null }>(`${base(storeId)}?limit=50${q ? `&q=${encodeURIComponent(q)}` : ''}`);
export const getCustomer = (api: ApiClient, storeId: string, id: string) => api.get<CustomerDetailResponse>(`${base(storeId)}/${encodeURIComponent(id)}`);
