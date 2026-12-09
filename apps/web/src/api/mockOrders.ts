import type { DisputeDto, OrderDetailResponse, OrderItemDto, OrderStatus, RefundDto } from '@venddly/shared';

/** Stateful order sample data (Figma Orders screens). Status changes, refunds, resends and disputes change it in memory. */

const STORE = '0193f2a0-7c1e-7b3a-9e2f-1a2b3c4d5e6f';
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const minsAhead = (m: number) => new Date(Date.now() + m * 60_000).toISOString();

type FullOrder = OrderDetailResponse['order'];
interface MockOrder {
  order: FullOrder;
  items: OrderItemDto[];
  refunds: RefundDto[];
  disputes: DisputeDto[];
}

const make = (
  id: string,
  num: string,
  name: string,
  status: OrderStatus,
  items: Array<[string, number, number]>,
  deliveryFeeKobo: number,
  extra: Partial<FullOrder> = {},
  disputes: DisputeDto[] = [],
): MockOrder => {
  const rows: OrderItemDto[] = items.map(([n, q, p], i) => ({
    id: `${id}-i${i}`,
    productId: `prod-${i}`,
    variantId: null,
    name: n,
    variantLabel: null,
    quantity: q,
    unitPriceKobo: p,
  }));
  const subtotalKobo = rows.reduce((s, r) => s + r.unitPriceKobo * r.quantity, 0);
  return {
    order: {
      id,
      orderNumber: num,
      trackingToken: `trk-${id}`,
      storeId: STORE,
      customerId: `cust-${name.toLowerCase()}`,
      status,
      subtotalKobo,
      deliveryFeeKobo,
      totalKobo: subtotalKobo + deliveryFeeKobo,
      requiresApproval: status === 'PENDING_APPROVAL',
      approvalReason: null,
      paidAt: null,
      createdAt: hoursAgo(1),
      customer: { id: `cust-${name.toLowerCase()}`, name, phoneNumber: '+2348030000000' },
      deliveryAddress: null,
      paymentLink: null,
      riderName: null,
      riderPhone: null,
      deliveredAt: null,
      reservation: null,
      ...extra,
    },
    items: rows,
    refunds: [],
    disputes,
  };
};

const orders: MockOrder[] = [
  make('o1043', '1043', 'Tunde', 'PENDING_APPROVAL', [['Leather sofa', 1, 180_000_00]], 0, {
    approvalReason: 'This order exceeds your item limit',
    createdAt: hoursAgo(0.2),
  }),
  make('o1042', '1042', 'Chioma', 'OUT_FOR_DELIVERY', [['Ankara bag', 2, 18_500_00]], 2_000_00, {
    paidAt: hoursAgo(30),
    createdAt: hoursAgo(31),
    deliveryAddress: '12 Admiralty Way, Lekki, Lagos',
  }),
  make('o1041', '1041', 'Tunde', 'PENDING_PAYMENT', [['Ankara bag', 1, 18_500_00]], 2_000_00, {
    paymentLink: 'https://paystack.com/pay/sample',
    reservation: { expiresAt: minsAhead(30), released: false },
  }),
  make('o1040', '1040', 'Ada', 'DELIVERED', [['Head wrap', 1, 6_000_00]], 0, { paidAt: hoursAgo(72), createdAt: hoursAgo(74) }),
  make('o1039', '1039', 'Kemi', 'DISPUTED', [['Ankara bag', 2, 18_500_00]], 2_000_00, { paidAt: hoursAgo(120), createdAt: hoursAgo(121) }, [
    {
      id: 'd318',
      orderId: 'o1039',
      amountKobo: 39_000_00,
      reason: 'Item not received',
      status: 'OPEN',
      evidenceUrls: [],
      dueAt: new Date(Date.now() + 5 * 86_400_000).toISOString(),
      createdAt: hoursAgo(10),
    },
  ]),
];

const find = (id: string) => orders.find((o) => o.order.id === id);
const body = (init: RequestInit) => (typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {});
const notFound = { __status: 404, error: { code: 'NOT_FOUND', message: 'Order not found.' } };
const summary = ({ deliveryAddress: _a, paymentLink: _p, riderName: _r, riderPhone: _rp, deliveredAt: _d, reservation: _res, ...s }: FullOrder) => s;
const detail = (o: MockOrder): OrderDetailResponse => ({
  order: o.order,
  items: o.items,
  customer: { ...o.order.customer, whatsappLid: null },
  refunds: o.refunds,
  disputes: o.disputes,
});
const afterPayout = (o: MockOrder) => Boolean(o.order.paidAt && Date.now() - Date.parse(o.order.paidAt) > 86_400_000);

type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;
const O = '^\\/api\\/v1\\/stores\\/[^/]+\\/orders';
const D = '^\\/api\\/v1\\/stores\\/[^/]+\\/disputes\\/([^/]+)';
const findDispute = (id: string) => {
  for (const o of orders) {
    const d = o.disputes.find((x) => x.id === id);
    if (d) return { o, d };
  }
  return null;
};

/** Order summaries for other sample routes (customers). */
export const sampleOrderSummaries = () => orders.map((o) => summary(o.order));

export const orderRoutes: Array<[string, RegExp, Handler]> = [
  [
    'GET',
    new RegExp(`${O}$`),
    (_m, _i, url) => {
      const statuses = url.searchParams.get('status')?.split(',');
      return { items: orders.filter((o) => !statuses || statuses.includes(o.order.status)).map((o) => summary(o.order)), nextCursor: null };
    },
  ],
  ['GET', new RegExp(`${O}\\/([^/]+)$`), (m) => (find(m[1]!) ? detail(find(m[1]!)!) : notFound)],
  [
    'PATCH',
    new RegExp(`${O}\\/([^/]+)\\/status$`),
    (m, init) => {
      const o = find(m[1]!);
      if (!o) return notFound;
      const status = body(init).status as OrderStatus;
      o.order = { ...o.order, status, ...(status === 'DELIVERED' ? { deliveredAt: new Date().toISOString() } : {}) };
      return { order: o.order };
    },
  ],
  [
    'POST',
    new RegExp(`${O}\\/([^/]+)\\/refund$`),
    (m, init) => {
      const o = find(m[1]!);
      if (!o) return notFound;
      const b = body(init);
      const amountKobo = typeof b.amountKobo === 'number' ? b.amountKobo : o.order.totalKobo;
      const isPostPayout = afterPayout(o);
      const refund: RefundDto = {
        id: `r${Date.now()}`,
        orderId: o.order.id,
        amountKobo,
        isPostPayout,
        debtCreatedKobo: isPostPayout ? amountKobo : 0,
        refundReference: `REF-${Date.now().toString(36).toUpperCase()}`,
        reason: String(b.reason ?? ''),
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };
      o.refunds.push(refund);
      if (amountKobo >= o.order.totalKobo) o.order = { ...o.order, status: 'REFUNDED' };
      return { refund, isPostPayout, debtCreatedKobo: refund.debtCreatedKobo };
    },
  ],
  [
    'POST',
    new RegExp(`${O}\\/([^/]+)\\/approve-cap$`),
    (m, init) => {
      const o = find(m[1]!);
      if (!o) return notFound;
      const action = body(init).action;
      if (action === 'REQUEST_HIGHER_LIMIT') return { order: o.order, limitRaiseRequested: true };
      const cancel = action === 'CANCEL';
      o.order = { ...o.order, status: cancel ? 'CANCELED' : 'PENDING_PAYMENT', requiresApproval: false };
      return cancel ? { order: o.order } : { order: o.order, paymentLinks: ['https://paystack.com/pay/part1', 'https://paystack.com/pay/part2'] };
    },
  ],
  [
    'POST',
    new RegExp(`${O}\\/([^/]+)\\/resend-payment-link$`),
    (m) => {
      const o = find(m[1]!);
      return o ? { ok: true, sentAt: new Date().toISOString(), paymentLink: o.order.paymentLink ?? '' } : notFound;
    },
  ],
  ['POST', new RegExp(`${D}\\/upload-url$`), () => ({ uploadUrl: 'mock://upload', publicUrl: `https://files.venddly.app/proof-${Date.now()}.jpg` })],
  [
    'POST',
    new RegExp(`${D}\\/evidence$`),
    (m, init) => {
      const f = findDispute(m[1]!);
      if (!f) return notFound;
      f.d.evidenceUrls = (body(init).evidenceUrls as string[]) ?? [];
      f.d.status = 'EVIDENCE_SUBMITTED';
      return { dispute: f.d };
    },
  ],
  [
    'POST',
    new RegExp(`${D}\\/accept$`),
    (m) => {
      const f = findDispute(m[1]!);
      if (!f) return notFound;
      f.d.status = 'LOST';
      f.o.order = { ...f.o.order, status: 'REFUNDED' };
      return { dispute: f.d, debtCreatedKobo: afterPayout(f.o) ? f.d.amountKobo : 0 };
    },
  ],
];
