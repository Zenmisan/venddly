import type { CustomerSummary } from '@venddly/shared';
import type { CustomerDetailResponse } from './customers';
import { sampleConversationItems } from './mockInbox';
import { sampleOrderSummaries } from './mockOrders';

/** Sample customers: the same people as the sample chats and orders, so links line up. */
const STORE = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const c = (id: string, name: string, phoneNumber: string, createdDays: number, extra: Partial<CustomerSummary> = {}): CustomerSummary => ({
  id: `cust-${id}`,
  storeId: STORE,
  name,
  phoneNumber,
  whatsappLid: null,
  notes: null,
  tags: [],
  optedOut: false,
  createdAt: daysAgo(createdDays),
  ...extra,
});

const customers: CustomerSummary[] = [
  c('tunde', 'Tunde', '+2348031111111', 1, { tags: ['Big orders'] }),
  c('chioma', 'Chioma', '+2348030000000', 2, { tags: ['Repeat buyer'], notes: 'Prefers delivery after 5pm.' }),
  c('ife', 'Ife', '+2348033333333', 4),
  c('ada', 'Ada', '+2348032222222', 6),
  c('kemi', 'Kemi', '+2348034444444', 9, { optedOut: true }),
];

type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;
const P = '^\\/api\\/v1\\/stores\\/[^/]+\\/customers';

export const customerRoutes: Array<[string, RegExp, Handler]> = [
  [
    'GET',
    new RegExp(`${P}$`),
    (_m, _i, url) => {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      return { items: customers.filter((x) => !q || (x.name ?? '').toLowerCase().includes(q) || (x.phoneNumber ?? '').includes(q)), nextCursor: null };
    },
  ],
  [
    'GET',
    new RegExp(`${P}\\/([^/]+)$`),
    (m): CustomerDetailResponse | object => {
      const customer = customers.find((x) => x.id === m[1]);
      if (!customer) return { __status: 404, error: { code: 'NOT_FOUND', message: 'Customer not found.' } };
      return {
        customer,
        orders: sampleOrderSummaries()
          .filter((o) => o.customerId === customer.id)
          .map(({ id, orderNumber, status, totalKobo, paidAt, createdAt }) => ({ id, orderNumber, status, totalKobo, paidAt, createdAt })),
        recentConversations: sampleConversationItems()
          .filter((x) => x.customerId === customer.id)
          .map(({ id, state, lastMessageAt }) => ({ id, state, lastMessageAt })),
      };
    },
  ],
];
