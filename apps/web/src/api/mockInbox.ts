import type { MessageDto } from '@venddly/shared';
import type { ConversationListItem } from '../features/inbox/inboxModel';
import type { ConversationDetail } from './inbox';

/** Stateful inbox sample data (Figma Inbox screens). Takeover, resume and send change it in memory. */

const STORE = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';
const ago = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
let seq = 100;
const msg = (conversationId: string, sender: MessageDto['sender'], content: string, minutes: number): MessageDto => ({
  id: `m${seq++}`,
  conversationId,
  sender,
  content,
  mediaUrl: null,
  mediaType: null,
  feedback: null,
  createdAt: ago(minutes),
});

interface MockChat {
  item: ConversationListItem;
  messages: MessageDto[];
  cart: ConversationDetail['conversation']['cart'];
  order: ConversationDetail['conversation']['latestOrder'];
}

const chat = (
  id: string,
  name: string,
  phone: string,
  state: ConversationListItem['state'],
  messages: [MessageDto['sender'], string][],
  extra: Partial<ConversationListItem> = {},
  order: MockChat['order'] = null,
  cart: MockChat['cart'] = null,
): MockChat => {
  const ms = messages.map(([s, c], i) => msg(id, s, c, (messages.length - i) * 3));
  return {
    item: {
      id,
      storeId: STORE,
      customerId: `cust-${id}`,
      channel: 'WHATSAPP',
      state,
      aiPausedUntil: null,
      aiPausedReason: null,
      lastMessageAt: ms.at(-1)!.createdAt,
      customer: { id: `cust-${id}`, name, phoneNumber: phone, whatsappLid: null },
      lastMessage: ms.at(-1)!,
      latestOrder: null,
      handoffReason: null,
      ...extra,
    },
    messages: ms,
    cart,
    order,
  };
};

const chats: MockChat[] = [
  chat(
    'chioma',
    'Chioma',
    '+2348030000000',
    'HANDOFF',
    [
      ['BUYER', 'Hi, how much is the ankara bag?'],
      ['AI', 'Hello! The ankara bag is ₦18,500. Want one?'],
      ['BUYER', 'Can you do ₦15,000 for 2?'],
      ['SYSTEM', 'Discounts are set to always ask you.'],
    ],
    { handoffReason: 'Asked for a discount on 2 bags' },
    { id: 'o1042', orderNumber: '1042', totalKobo: 39_000_00, status: 'PENDING_PAYMENT', createdAt: ago(5) },
    {
      id: 'cart1',
      updatedAt: ago(4),
      items: [{ id: 'ci1', productId: 'p1', productName: 'Ankara bag', variantId: null, variantLabel: null, quantity: 2, unitPriceKobo: 18_500_00 }],
    },
  ),
  chat(
    'tunde',
    'Tunde',
    '+2348031111111',
    'BUSINESS_ACTIVE',
    [
      ['BUYER', 'I will take the black sneakers, size 42'],
      ['AI', 'Great choice. Your total is ₦25,000. Pay securely here: pay.venddly.app/x8k2'],
    ],
    { handoffReason: 'Payment link sent', latestOrder: { status: 'PENDING_PAYMENT', totalKobo: 25_000_00 } },
    { id: 'o1043', orderNumber: '1043', totalKobo: 25_000_00, status: 'PENDING_PAYMENT', createdAt: ago(6) },
  ),
  chat(
    'ada',
    'Ada',
    '+2348032222222',
    'BUSINESS_ACTIVE',
    [
      ['AI', 'Payment received. Thank you! Order #1041 is being prepared.'],
      ['BUYER', 'Thanks, received!'],
    ],
    { latestOrder: { status: 'PAID', totalKobo: 16_500_00 } },
    { id: 'o1041', orderNumber: '1041', totalKobo: 16_500_00, status: 'PAID', createdAt: ago(60) },
  ),
  chat('ife', 'Ife', '+2348033333333', 'BUSINESS_ACTIVE', [
    ['BUYER', 'Do you deliver to Ajah?'],
    ['AI', 'Yes, we deliver to Ajah'],
  ]),
];

const find = (id: string) => chats.find((c) => c.item.id === id);
const body = (init: RequestInit) => (typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {});
const notFound = { __status: 404, error: { code: 'NOT_FOUND', message: 'Conversation not found.' } };

const PAID = ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;

/** Conversation list items for other sample routes (customers). */
export const sampleConversationItems = () => chats.map((c) => c.item);

export const inboxRoutes: Array<[string, RegExp, Handler]> = [
  [
    'GET',
    /^\/api\/v1\/stores\/[^/]+\/conversations$/,
    (_m, _i, url) => {
      const filter = url.searchParams.get('filter') ?? 'ALL';
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      const items = chats
        .map((c) => c.item)
        .filter((c) => c.state !== 'PERSONAL')
        .filter((c) =>
          filter === 'NEEDS_YOU'
            ? c.state === 'HANDOFF'
            : filter === 'PAID'
              ? PAID.includes(c.latestOrder?.status ?? '')
              : filter === 'ACTIVE'
                ? c.state === 'BUSINESS_ACTIVE'
                : true,
        )
        .filter((c) => !q || (c.customer.name ?? '').toLowerCase().includes(q) || (c.customer.phoneNumber ?? '').includes(q))
        .sort((a, b) => (a.state === 'HANDOFF' ? -1 : 0) - (b.state === 'HANDOFF' ? -1 : 0) || b.lastMessageAt.localeCompare(a.lastMessageAt));
      return { items, nextCursor: null };
    },
  ],
  [
    'GET',
    /^\/api\/v1\/stores\/[^/]+\/conversations\/([^/]+)$/,
    (m) => {
      const c = find(m[1]!);
      if (!c) return notFound;
      const { lastMessage: _last, ...item } = c.item;
      const detail: ConversationDetail = {
        conversation: {
          ...item,
          customer: { ...c.item.customer, optedOut: false, notes: null, tags: [] },
          latestOrder: c.order,
          cart: c.cart,
        },
        messages: c.messages,
      };
      return detail;
    },
  ],
  [
    'POST',
    /^\/api\/v1\/stores\/[^/]+\/conversations\/([^/]+)\/messages$/,
    (m, init) => {
      const c = find(m[1]!);
      if (!c) return notFound;
      const message = msg(c.item.id, 'MERCHANT', String(body(init).content ?? ''), 0);
      c.messages.push(message);
      // Sending pauses the AI for this chat, as the contract says.
      c.item = { ...c.item, state: 'PAUSED', aiPausedReason: 'MANUAL_TAKEOVER', lastMessage: message, lastMessageAt: message.createdAt, handoffReason: null };
      return { message };
    },
  ],
  [
    'POST',
    /^\/api\/v1\/stores\/[^/]+\/conversations\/([^/]+)\/takeover$/,
    (m, init) => {
      const c = find(m[1]!);
      if (!c) return notFound;
      const resume = body(init).action === 'RESUME_AI';
      c.item = resume
        ? { ...c.item, state: 'BUSINESS_ACTIVE', aiPausedUntil: null, aiPausedReason: null, handoffReason: null }
        : { ...c.item, state: 'PAUSED', aiPausedUntil: '2099-01-01T00:00:00Z', aiPausedReason: 'MANUAL_TAKEOVER' };
      return { state: c.item.state, aiPausedUntil: c.item.aiPausedUntil };
    },
  ],
  [
    'POST',
    /^\/api\/v1\/stores\/[^/]+\/conversations\/([^/]+)\/mark-personal$/,
    (m) => {
      const c = find(m[1]!);
      if (!c) return notFound;
      c.item = { ...c.item, state: 'PERSONAL' };
      return { ok: true };
    },
  ],
];
