import type { NotificationDto } from '@venddly/shared';

const STORE = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';
const minsAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const n = (id: string, type: string, title: string, body: string, dataJson: unknown, mins: number, read = false): NotificationDto => ({
  id,
  storeId: STORE,
  type,
  title,
  body,
  dataJson,
  readAt: read ? minsAgo(mins - 1) : null,
  createdAt: minsAgo(mins),
});

let items: NotificationDto[] = [
  n('n1', 'HANDOFF', 'Chioma needs you', 'She asked for a discount on 2 bags. The AI is waiting for you.', { conversationId: 'chioma' }, 4),
  n('n2', 'NEW_ORDER', 'New paid order #1042', 'Tunde paid ₦39,000 for Ankara bag (Red).', { orderId: 'o1042' }, 52),
  n('n3', 'LOW_STOCK', 'Ankara scarf is running low', 'Only 2 left. The AI stops selling it at 0.', { productId: 'p2' }, 180, true),
  n('n4', 'CREDIT_EXPIRY', '320 credits expire in 7 days', 'Use them or top up to keep the AI on.', null, 60 * 20, true),
  n('n5', 'DISPUTE', 'A payment was disputed', 'Order #1039. Send proof before the deadline.', { orderId: 'o1039', disputeId: 'd318' }, 60 * 30, true),
];

type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;
export const notificationRoutes: Array<[string, RegExp, Handler]> = [
  ['GET', /^\/api\/v1\/stores\/[^/]+\/notifications$/, () => ({ items, unreadCount: items.filter((x) => !x.readAt).length, nextCursor: null })],
  [
    'POST',
    /^\/api\/v1\/stores\/[^/]+\/notifications\/read-all$/,
    () => {
      const now = new Date().toISOString();
      items = items.map((x) => ({ ...x, readAt: x.readAt ?? now }));
      return { ok: true };
    },
  ],
];
