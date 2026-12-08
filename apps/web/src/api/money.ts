import type {
  BankDto,
  BillingPlansResponse,
  CreditLedgerEntryDto,
  MoneyOverviewResponse,
  PlanTier,
  SettlementRecordDto,
  VenddlyInvoiceDto,
} from '@venddly/shared';
import type { ApiClient } from './client';

/** GET /money/overview (docs/API_CONTRACT.md section 8). Loop B (sales) and Loop A (billing) stay separate. */
export type MoneyOverview = MoneyOverviewResponse;

const store = (id: string) => `/stores/${encodeURIComponent(id)}`;
type Page<T> = { items: T[]; nextCursor: string | null };

export const moneyKeys = {
  all: (storeId: string) => ['money', storeId] as const,
  overview: (storeId: string) => ['money', storeId, 'overview'] as const,
  settlements: (storeId: string) => ['money', storeId, 'settlements'] as const,
  ledger: (storeId: string) => ['money', storeId, 'ledger'] as const,
  invoices: (storeId: string) => ['money', storeId, 'invoices'] as const,
  plans: ['billing-plans'] as const,
  banks: ['banks'] as const,
};

export const getMoneyOverview = (api: ApiClient, storeId: string) => api.get<MoneyOverview>(`${store(storeId)}/money/overview`);
export const getPlans = (api: ApiClient) => api.get<BillingPlansResponse>('/billing/plans');
export const getBanks = (api: ApiClient) => api.get<{ items: BankDto[] }>('/banks');
export const listSettlements = (api: ApiClient, storeId: string) => api.get<Page<SettlementRecordDto>>(`${store(storeId)}/settlements`);
export const listLedger = (api: ApiClient, storeId: string) => api.get<Page<CreditLedgerEntryDto>>(`${store(storeId)}/billing/credits/ledger`);
export const listInvoices = (api: ApiClient, storeId: string) => api.get<Page<VenddlyInvoiceDto>>(`${store(storeId)}/billing/invoices`);

export const subscribe = (api: ApiClient, storeId: string, body: { tier: Exclude<PlanTier, 'ENTERPRISE'>; autoRenew: boolean; acceptedAutoRenewConsent?: boolean }) =>
  api.post<{ authorizationUrl: string; reference: string } | { switched: true; tier: PlanTier }>(`${store(storeId)}/billing/subscribe`, body);
export const topUp = (api: ApiClient, storeId: string, body: { packageId: string; acceptedExpiryAndNoRefund: true }) =>
  api.post<{ authorizationUrl: string; reference: string; credits: number; amountKobo: number }>(`${store(storeId)}/billing/topup`, body);
export const payDebt = (api: ApiClient, storeId: string) =>
  api.post<{ authorizationUrl: string; reference: string; amountKobo: number }>(`${store(storeId)}/money/debt/pay`, {});
export const cancelPlan = (api: ApiClient, storeId: string) =>
  api.post<{ cancelAtPeriodEnd: true; currentPeriodEnd: string | null }>(`${store(storeId)}/billing/cancel`, {});
export const resolveAccount = (api: ApiClient, storeId: string, body: { bankCode: string; accountNumber: string }) =>
  api.post<{ accountName: string; accountNumber: string }>(`${store(storeId)}/payout-setup/resolve`, body);
export const setupPayout = (
  api: ApiClient,
  storeId: string,
  body: { businessName: string; bankCode: string; bankName: string; accountNumber: string; acceptedPaymentsTerms: true },
) => api.post<{ payoutAccountName: string; paystackSubaccountCode: string; payoutVerified: true }>(`${store(storeId)}/payout-setup`, body);
