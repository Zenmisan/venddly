import type { AiGuardrailsInput, AiRuleDto, BusinessHoursInput, DeliveryZoneDto, NotificationPreferencesInput, StoreSettingsResponse } from '@venddly/shared';
import type { ConsentRecord, ReplyReview, TeamMember } from './settings';

/** Settings sample data. Proposed routes (#21) are mocked too so the screens can be checked. */
const STORE = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';
const ago = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const day = (closed = false) => ({ closed, open: '08:00', close: '20:00' });

const state = {
  store: {
    id: STORE,
    name: "Mama Cee's Fabrics",
    slug: 'mama-cee',
    category: 'Fashion and fabrics',
    description: 'Ankara, aso-oke and ready-to-wear from Yaba market.',
    aiName: 'Amaka',
    aiTone: 'Friendly',
    customGreeting: "Hi, welcome to Mama Cee's Fabrics! How can I help?",
    chatMode: 'SMART_AUTO',
    manualPauseMinutes: 30,
    awayMessageEnabled: true,
    awayMessageText: 'Hi, we are away. We will reply soon.',
    buyerDisclosureText: null,
    portfolioUrls: [],
    isLive: true,
  } as StoreSettingsResponse['store'],
  hours: { enabled: true, days: { mon: day(), tue: day(), wed: day(), thu: day(), fri: day(), sat: day(), sun: day(true) } } as BusinessHoursInput,
  guardrails: {
    maxDiscountPercent: 0,
    minOrderTotalForDiscountKobo: 0,
    approveOrdersOverKobo: null,
    escalateOnRefundRequest: true,
    escalateOnAngryCustomer: true,
    escalateOnCustomQuote: true,
    customEscalationKeywords: [],
  } as AiGuardrailsInput,
  notifications: {
    newOrder: true,
    handoff: true,
    lowStock: true,
    whatsappDisconnect: true,
    creditExpiry: true,
    dispute: true,
    channels: { push: true, email: true, inApp: true },
  } as NotificationPreferencesInput,
  zones: [
    { id: 'z1', storeId: STORE, name: 'Lagos Island', feeKobo: 1_500_00, estimatedTimeText: 'Same day', freeDeliveryThresholdKobo: null, pickupAvailable: false },
    { id: 'z2', storeId: STORE, name: 'Lekki and Ajah', feeKobo: 2_500_00, estimatedTimeText: '1 to 2 days', freeDeliveryThresholdKobo: null, pickupAvailable: false },
    { id: 'z3', storeId: STORE, name: 'Mainland', feeKobo: 2_000_00, estimatedTimeText: '1 to 2 days', freeDeliveryThresholdKobo: null, pickupAvailable: true },
  ] as DeliveryZoneDto[],
  rules: [
    { id: 'r1', storeId: STORE, triggerTopic: 'Fabric care', instruction: 'Tell customers to hand wash Ankara in cold water.', sourceMessageId: null, isActive: true, createdAt: ago(3) },
  ] as AiRuleDto[],
  team: [
    { id: 'm1', userId: 'neon_usr_mamacee', email: 'mamacee@example.com', name: 'Cee Okafor', role: 'OWNER', acceptedAt: ago(40) },
    { id: 'm2', userId: 'neon_usr_ngozi', email: 'ngozi@example.com', name: 'Ngozi', role: 'SALES_REP', acceptedAt: ago(10) },
  ] as TeamMember[],
  consents: [
    { id: 'c1', documentType: 'TERMS_OF_SERVICE', documentVersion: '2026-11', acceptedAtUtc: ago(40), userEmail: 'mamacee@example.com' },
    { id: 'c2', documentType: 'PRIVACY_POLICY', documentVersion: '2026-11', acceptedAtUtc: ago(40), userEmail: 'mamacee@example.com' },
    { id: 'c3', documentType: 'GO_LIVE_ACKNOWLEDGMENT', documentVersion: '2026-11', acceptedAtUtc: ago(38), userEmail: 'mamacee@example.com' },
    { id: 'c4', documentType: 'AUTO_RENEW_CONSENT', documentVersion: '2026-11', acceptedAtUtc: ago(8), userEmail: 'mamacee@example.com' },
  ] as ConsentRecord[],
  reviews: [
    { id: 'rv1', conversationId: 'c-ada', customerMessage: 'Is the bag waterproof?', aiReply: 'Yes, it is fully waterproof.', reason: 'Your product page does not say this.', createdAt: ago(0) },
    { id: 'rv2', conversationId: 'c-tunde', customerMessage: 'Do you deliver to Ibadan?', aiReply: 'Yes, delivery to Ibadan is ₦3,000.', reason: 'Ibadan is not one of your delivery zones.', createdAt: ago(1) },
  ] as ReplyReview[],
};

const body = (init: RequestInit) => (typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {});
type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;
const S = '^\\/api\\/v1\\/stores\\/[^/]+';
const r = (path: string) => new RegExp(`${S}${path}$`);
let seq = 10;

export const settingsRoutes: Array<[string, RegExp, Handler]> = [
  ['GET', r('\\/settings'), () => ({ store: state.store, businessHours: state.hours, guardrails: state.guardrails, notifications: state.notifications })],
  ['PATCH', r('\\/profile'), (_m, i) => ((state.store = { ...state.store, ...body(i) }), { store: state.store })],
  ['PATCH', r('\\/greeting'), (_m, i) => ((state.store = { ...state.store, ...body(i) }), { store: state.store })],
  ['PATCH', r('\\/hours'), (_m, i) => ((state.hours = body(i) as BusinessHoursInput), { businessHours: state.hours })],
  ['PATCH', r('\\/guardrails'), (_m, i) => ((state.guardrails = body(i) as AiGuardrailsInput), { guardrails: state.guardrails })],
  ['PATCH', r('\\/notification-preferences'), (_m, i) => ((state.notifications = body(i) as NotificationPreferencesInput), { preferences: state.notifications })],
  ['POST', r('\\/go-live'), (_m, i) => ((state.store = { ...state.store, isLive: Boolean(body(i).isLive) }), { isLive: state.store.isLive })],
  ['GET', r('\\/delivery-zones'), () => ({ items: state.zones })],
  [
    'POST',
    r('\\/delivery-zones'),
    (_m, i) => {
      const zone = { id: `z${++seq}`, storeId: STORE, estimatedTimeText: null, freeDeliveryThresholdKobo: null, pickupAvailable: false, ...body(i) } as DeliveryZoneDto;
      state.zones = [...state.zones, zone];
      return { zone };
    },
  ],
  ['PATCH', r('\\/delivery-zones\\/([^/]+)'), (m, i) => { state.zones = state.zones.map((z) => (z.id === m[1] ? { ...z, ...body(i) } : z)); return { zone: state.zones.find((z) => z.id === m[1]) }; }],
  ['DELETE', r('\\/delivery-zones\\/([^/]+)'), (m) => ((state.zones = state.zones.filter((z) => z.id !== m[1])), { ok: true })],
  ['GET', r('\\/ai-rules'), () => ({ items: state.rules })],
  [
    'POST',
    r('\\/ai-rules'),
    (_m, i) => {
      const b = body(i);
      const rule = { id: `r${++seq}`, storeId: STORE, sourceMessageId: null, isActive: true, createdAt: new Date().toISOString(), triggerTopic: String(b.triggerTopic), instruction: String(b.instruction) };
      state.rules = [rule, ...state.rules];
      return { rule };
    },
  ],
  ['DELETE', r('\\/ai-rules\\/([^/]+)'), (m) => ((state.rules = state.rules.filter((x) => x.id !== m[1])), { ok: true })],
  ['GET', r('\\/team'), () => ({ members: state.team })],
  ['PATCH', r('\\/team\\/([^/]+)'), (m, i) => { state.team = state.team.map((x) => (x.id === m[1] ? { ...x, role: body(i).role as TeamMember['role'] } : x)); return { member: state.team.find((x) => x.id === m[1]) }; }],
  ['DELETE', r('\\/team\\/([^/]+)'), (m) => ((state.team = state.team.filter((x) => x.id !== m[1])), { ok: true })],
  ['POST', r('\\/team\\/invite'), () => ({ inviteId: `inv_${++seq}` })],
  ['GET', r('\\/consents'), () => ({ items: state.consents })],
  ['GET', r('\\/ai\\/reviews'), () => ({ items: state.reviews })],
  [
    'POST',
    r('\\/ai\\/reviews\\/([^/]+)'),
    (m, i) => {
      const b = body(i);
      const rv = state.reviews.find((x) => x.id === m[1]);
      state.reviews = state.reviews.filter((x) => x.id !== m[1]);
      if (b.verdict !== 'WRONG' || !rv) return { ok: true, verdict: b.verdict };
      const rule = { id: `r${++seq}`, storeId: STORE, sourceMessageId: null, isActive: true, createdAt: new Date().toISOString(), triggerTopic: rv.customerMessage.slice(0, 160), instruction: String(b.correctAnswer) };
      state.rules = [rule, ...state.rules];
      return { ok: true, verdict: 'WRONG', aiRuleId: rule.id };
    },
  ],
  ['POST', /^\/api\/v1\/me\/data-export$/, () => ({ requestId: `exp_${++seq}` })],
  ['POST', /^\/api\/v1\/me\/deletion-request$/, () => ({ requestId: `del_${++seq}` })],
];
