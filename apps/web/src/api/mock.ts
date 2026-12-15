import type { FetchLike } from './client';
import { inboxRoutes } from './mockInbox';
import { orderRoutes } from './mockOrders';
import { catalogRoutes, proofRoutes } from './mockCatalog';
import { customerRoutes } from './mockCustomers';
import { waState, whatsappRoutes } from './mockWhatsApp';
import { moneyRoutes } from './mockMoney';
import { settingsRoutes } from './mockSettings';
import { notificationRoutes } from './mockNotifications';
import type { HomeResponse, MeResponse, PublicOrderResponse, StatusStripResponse } from './types';

/**
 * In-browser mock of docs/API_CONTRACT.md, used while apps/api (Track 2A) is being built.
 * Enabled with VITE_API_MODE=mock (the default in dev). Data mirrors the UI/UX Plan wireframes.
 */

export const MOCK_STORE_ID = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';

const now = () => new Date().toISOString();
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const me: MeResponse = {
  user: { id: 'neon_usr_mamacee', email: 'mamacee@example.com', name: 'Mama Cee', phoneNumber: '+2348030000000', marketingOptIn: false },
  stores: [
    { id: MOCK_STORE_ID, name: "Mama Cee's Fabrics", slug: 'mama-cee', role: 'OWNER', isLive: true, onboardingStep: 11 },
  ],
  pendingConsents: [],
};

const statusStrip: StatusStripResponse = {
  whatsappStatus: 'CONNECTED',
  aiLive: true,
  aiOffReason: null,
  planTier: 'STARTER',
  planStatus: 'ACTIVE',
  trialEndsAt: null,
  usagePercent: 62,
  creditsRemaining: 0,
  inHeadroom: false,
  pendingHandoffs: 3,
  payoutVerified: false,
};

/** YYYY-MM-DD for `n` days ago (local time). */
function daysAgoDate(n: number): string {
  const d = new Date(Date.now() - n * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const home: HomeResponse = {
  // Matches the Figma Home screen (node 27:2252).
  todaySalesKobo: 48_500_00,
  todayOrdersCount: 7,
  todaySalesChangePct: 18,
  // Sample week for mock mode only (the live API returns the store's real paid orders).
  salesLast7Days: [21_000_00, 0, 35_500_00, 12_000_00, 52_000_00, 41_000_00, 48_500_00].map((salesKobo, i) => ({
    date: daysAgoDate(6 - i),
    salesKobo,
    ordersCount: salesKobo === 0 ? 0 : Math.max(1, Math.round(salesKobo / 7_000_00)),
  })),
  funnel7d: { conversations: 64, carts: 29, checkouts: 21, paid: 17 },
  needsYou: [
    { type: 'HANDOFF', title: 'Chioma', detail: 'Asked for a discount on 2 bags', entityId: 'conv-chioma', createdAt: minutesAgo(5) },
    { type: 'HANDOFF', title: 'Tunde', detail: 'Payment link not paid after 1 hour', entityId: 'conv-tunde', createdAt: minutesAgo(60) },
    { type: 'HANDOFF', title: 'Ada', detail: 'Wants delivery to Abuja', entityId: 'conv-ada', createdAt: minutesAgo(90) },
  ],
  setupChecklist: [
    { id: 'whatsapp', label: 'Link WhatsApp', done: true },
    { id: 'products', label: 'Add your first products', done: true },
    { id: 'payout', label: 'Add your bank account', done: false },
    { id: 'ignore-list', label: 'Protect personal chats', done: false },
    { id: 'go-live', label: 'Go live', done: false },
  ],
  recentChats: [
    {
      conversationId: 'conv-amaka',
      customerName: 'Amaka',
      lastMessagePreview: 'Thank you, I have paid',
      stateLabel: 'Paid',
      orderTotalKobo: 16_500_00,
      updatedAt: minutesAgo(2),
    },
    {
      conversationId: 'conv-chi',
      customerName: 'Chi',
      lastMessagePreview: 'Do you have size 12?',
      stateLabel: 'Browsing',
      orderTotalKobo: null,
      updatedAt: minutesAgo(14),
    },
  ],
  latestBriefing: {
    summary: 'Yesterday you made ₦48,000 from 9 orders. Ankara Set is your best seller and is running low.',
    createdAt: now(),
  },
};

const publicOrder: PublicOrderResponse = {
  orderNumber: '1042',
  storeName: "Mama Cee's Fabrics",
  status: 'PAID',
  items: [{ name: 'Ankara Set', variantLabel: 'Size 12', quantity: 1, unitPriceKobo: 15_500_00 }],
  subtotalKobo: 15_500_00,
  deliveryFeeKobo: 1_000_00,
  totalKobo: 16_500_00,
  paidAt: minutesAgo(30),
  deliveryAddress: '12 Admiralty Way, Lekki, Lagos',
  soldByLabel: "Sold by Mama Cee's Fabrics · Payments processed by Paystack",
};

type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;

const routes: Array<[method: string, pattern: RegExp, handler: Handler]> = [
  ...inboxRoutes,
  ...orderRoutes,
  ...catalogRoutes,
  ...proofRoutes,
  ...customerRoutes,
  ...whatsappRoutes,
  ...moneyRoutes,
  ...settingsRoutes,
  ...notificationRoutes,
  // ?mockInvite=expired|wrong|member shows the failure states of Accept invite.
  [
    'POST',
    /^\/api\/v1\/invites\/[^/]+\/accept$/,
    () => {
      const v = new URLSearchParams(location.search).get('mockInvite');
      if (v === 'expired') return { __status: 410, error: { code: 'INVITE_EXPIRED', message: 'Invite expired.' } };
      if (v === 'wrong') return { __status: 403, error: { code: 'INVITE_EMAIL_MISMATCH', message: 'Wrong account.' } };
      if (v === 'member') return { __status: 409, error: { code: 'ALREADY_MEMBER', message: 'Already a member.' } };
      return { storeId: me.stores[0]!.id, storeName: me.stores[0]!.name, role: 'SALES_REP' };
    },
  ],
  ['GET', /^\/api\/v1\/me$/, () => me],
  [
    'PATCH',
    /^\/api\/v1\/me$/,
    (_m, init) => {
      me.user = { ...me.user, ...(JSON.parse(String(init.body ?? '{}')) as Partial<typeof me.user>) };
      return { user: me.user };
    },
  ],
  ['GET', /^\/api\/v1\/stores\/[^/]+\/status-strip$/, () => ({ ...statusStrip, whatsappStatus: waState.status })],
  ['GET', /^\/api\/v1\/stores\/[^/]+\/home$/, () => home],
  ['GET', /^\/api\/v1\/stores\/[^/]+\/insights$/, (_m, _i, url) => sampleInsights(url.searchParams.get('period') === '30d' ? '30d' : '7d')],
  ['POST', /^\/api\/v1\/stores\/[^/]+\/insights\/ask$/, () => ({
    answer: 'Sample answer: Ankara Set brought in the most money this week. Two customers have payment links open, so a gentle reminder could close ₦45,000.',
  })],
  ['POST', /^\/api\/v1\/public\/demo-chat$/, () => ({
    reply: 'Sample reply: our Vitamin C Brightening Serum is ₦12,000 and the Whipped Shea Body Butter is ₦8,500. Delivery to Lekki or VI is ₦2,500, same day. Which one would you like?',
  })],
  ['POST', /^\/api\/v1\/stores\/[^/]+\/advisor\/ask$/, () => ({
    answer: 'Sample answer: Ankara Set sold best this week and has 3 left. Restock it first, then follow up with Tunde, whose payment link is still unpaid.',
  })],
  ['GET', /^\/api\/v1\/public\/orders\/[^/]+$/, () => publicOrder],
  ['POST', /^\/api\/v1\/stores$/, () => ({ store: { id: MOCK_STORE_ID, name: me.stores[0]!.name, slug: me.stores[0]!.slug } })],
  ['POST', /^\/api\/v1\/consents$/, () => ({ id: 'consent-mock', acceptedAtUtc: new Date().toISOString() })],
  ['PATCH', /^\/api\/v1\/stores\/[^/]+\/onboarding$/, () => ({ onboardingStep: 3 })],
];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/**
 * Sample-data only: add ?mockState=signed-out | maintenance | home-error | home-loading to the page URL
 * to see the app-wide states from Figma "States" (16:2239). /me still works so the app shell loads.
 */
function forcedState(path: string): Response | 'hang' | null {
  let state: string | null = null;
  try {
    state = new URLSearchParams(window.location.search).get('mockState');
  } catch {
    return null;
  }
  if (!state || path === '/api/v1/me') return null;
  if (state === 'signed-out') return json({ error: { code: 'UNAUTHORIZED', message: 'Could not verify your session.' } }, 401);
  if (state === 'maintenance') return json({ error: { code: 'MAINTENANCE', message: 'Back soon.' } }, 503);
  if (path.endsWith('/home') && state === 'home-error') return json({ error: { code: 'HTTP_500', message: 'x' } }, 500);
  if (path.endsWith('/home') && state === 'home-loading') return 'hang';
  return null;
}

export function createMockFetch(options: { latencyMs?: number } = {}): FetchLike {
  const latency = options.latencyMs ?? 250;
  return async (input, init = {}) => {
    if (latency > 0) await new Promise((r) => setTimeout(r, latency));
    const method = (init.method ?? 'GET').toUpperCase();
    const url = new URL(input, 'http://mock.local');
    const forced = forcedState(url.pathname);
    if (forced === 'hang') return new Promise<Response>(() => undefined);
    if (forced) return forced;
    for (const [m, pattern, handler] of routes) {
      const match = url.pathname.match(pattern);
      if (m === method && match) {
        const out = handler(match, init, url) as { __status?: number } | undefined;
        if (out && typeof out === 'object' && '__status' in out) {
          const { __status, ...rest } = out;
          return json(rest, __status);
        }
        return json(out);
      }
    }
    return json({ error: { code: 'NOT_FOUND', message: 'We could not find that. Go back and try again.' } }, 404);
  };
}

/** Sample insights for the sample-data server only. */
function sampleInsights(period: '7d' | '30d') {
  const k = period === '30d' ? 4 : 1;
  return {
    period,
    metrics: [
      { key: 'sales', label: 'Sales', valueKobo: 210_000_00 * k, changePct: 12, tone: 'positive' },
      { key: 'awaiting', label: 'Awaiting payment', valueKobo: 45_000_00, changePct: null, tone: 'warning' },
      { key: 'abandoned', label: 'Abandoned checkouts', valueCount: 4 * k, changePct: -20, tone: 'neutral' },
      { key: 'lowStock', label: 'Low stock items', valueCount: 1, changePct: null, tone: 'critical' },
    ],
    signals: [
      { title: 'Sales are up', description: 'You sold 12% more than the previous period, mostly on Monday and today.', tone: 'positive' },
      { title: 'Two payment links are still open', description: 'Tunde and one other customer have not paid. Links expire after the 30 minute hold.', tone: 'warning' },
      { title: 'Ankara scarf is running low', description: 'Only 2 left. The AI will stop offering it when it sells out.', tone: 'critical' },
    ],
    recommendations: ['Restock Ankara scarf before the weekend.', 'Follow up with customers who have open payment links.', 'Add photos to Leather slides so the AI can show them.'],
    topProducts: [
      { productId: 'p1', name: 'Ankara bag', unitsSold: 9 * k, salesKobo: 166_500_00 * k },
      { productId: 'p2', name: 'Ankara scarf', unitsSold: 6 * k, salesKobo: 36_000_00 * k },
    ],
    bestDay: { date: new Date().toISOString().slice(0, 10), salesKobo: 48_500_00 },
    narrative:
      'Sample data. Sales grew this period, led by the Ankara bag.\n\nMost chats that reached checkout paid within the hour. Two are still open.\n\nRestock the Ankara scarf and follow up on unpaid links to keep the trend going.',
  };
}
