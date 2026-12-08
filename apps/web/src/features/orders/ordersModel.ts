import type { OrderStatus } from '@venddly/shared';

export type Tone = 'accent' | 'warning' | 'danger' | 'neutral' | 'success';

const BADGES: Record<OrderStatus, { label: string; tone: Tone }> = {
  PENDING_APPROVAL: { label: 'Needs approval', tone: 'warning' },
  PENDING_PAYMENT: { label: 'Awaiting payment', tone: 'warning' },
  PAID: { label: 'Paid', tone: 'accent' },
  // Figma shows the payment state in the list: a paid order on its way still reads Paid.
  PROCESSING: { label: 'Paid', tone: 'accent' },
  OUT_FOR_DELIVERY: { label: 'Paid', tone: 'accent' },
  DELIVERED: { label: 'Delivered', tone: 'neutral' },
  CANCELED: { label: 'Cancelled', tone: 'neutral' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
  DISPUTED: { label: 'Disputed', tone: 'danger' },
};

export const orderBadge = (s: OrderStatus) => BADGES[s];

export const ORDER_FILTERS = [
  { id: 'all', label: 'All', statuses: null },
  { id: 'to-pay', label: 'To pay', statuses: ['PENDING_APPROVAL', 'PENDING_PAYMENT'] },
  { id: 'to-ship', label: 'To ship', statuses: ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY'] },
  { id: 'done', label: 'Done', statuses: ['DELIVERED', 'CANCELED', 'REFUNDED', 'DISPUTED'] },
] as const satisfies ReadonlyArray<{ id: string; label: string; statuses: readonly OrderStatus[] | null }>;

export type OrderFilterId = (typeof ORDER_FILTERS)[number]['id'];

export function orderFilterStatuses(id: string): OrderStatus[] | null {
  const f = ORDER_FILTERS.find((x) => x.id === id);
  return f?.statuses ? [...f.statuses] : null;
}

const NEXT: Partial<Record<OrderStatus, { label: string; status: 'PROCESSING' | 'OUT_FOR_DELIVERY' | 'DELIVERED' }>> = {
  PAID: { label: 'Mark as packed', status: 'PROCESSING' },
  PROCESSING: { label: 'Mark as out for delivery', status: 'OUT_FOR_DELIVERY' },
  OUT_FOR_DELIVERY: { label: 'Mark as delivered', status: 'DELIVERED' },
};

/** The one main button on a paid order (Figma "Order #1042": Mark as delivered). */
export const nextAction = (s: OrderStatus) => NEXT[s] ?? null;

const PATH: OrderStatus[] = ['PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const LABELS = ['Packed', 'Out for delivery', 'Delivered'];

/** Figma "Delivery status" chips: Packed, Out for delivery, Delivered. */
export function deliverySteps(s: OrderStatus): Array<{ label: string; state: 'done' | 'current' | 'todo' }> {
  const at = PATH.indexOf(s);
  return LABELS.map((label, i) => ({ label, state: at < 0 ? 'todo' : i < at ? 'done' : i === at ? 'current' : 'todo' }));
}

/** Refunds and cancellations need the money back first; PAID and later only. */
export const canRefund = (s: OrderStatus) => ['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(s);

/** A refund more than 24 hours after payment comes out of a payout already sent (same rule as the API). */
export const isAfterPayout = (paidAt: string | null, now = Date.now()) =>
  Boolean(paidAt && now - new Date(paidAt).getTime() > 24 * 60 * 60 * 1000);
