import type { InsightsPeriod, InsightsResponse } from '@venddly/shared';
import type { ApiClient } from './client';

/** Insights (#25b): GET /stores/:id/insights?period=, POST /stores/:id/insights/ask. Owners only. */
const base = (storeId: string) => `/stores/${encodeURIComponent(storeId)}/insights`;

export const insightsKeys = {
  period: (storeId: string, period: InsightsPeriod) => ['insights', storeId, period] as const,
};

export const getInsights = (api: ApiClient, storeId: string, period: InsightsPeriod) => api.get<InsightsResponse>(`${base(storeId)}?period=${period}`);

export const askInsights = (api: ApiClient, storeId: string, period: InsightsPeriod, question: string) =>
  api.post<{ answer: string }>(`${base(storeId)}/ask`, { period, question });
