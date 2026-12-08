import { describe, expect, test } from 'bun:test';
import { ORDER_FILTERS, isAfterPayout, deliverySteps, nextAction, orderBadge, orderFilterStatuses } from './ordersModel';

describe('orderBadge', () => {
  test('matches Figma labels and tones', () => {
    expect(orderBadge('PAID')).toEqual({ label: 'Paid', tone: 'accent' });
    expect(orderBadge('PENDING_PAYMENT')).toEqual({ label: 'Awaiting payment', tone: 'warning' });
    expect(orderBadge('DELIVERED')).toEqual({ label: 'Delivered', tone: 'neutral' });
    expect(orderBadge('PENDING_APPROVAL')).toEqual({ label: 'Needs approval', tone: 'warning' });
    expect(orderBadge('DISPUTED').tone).toBe('danger');
  });
});

describe('filters', () => {
  test('Figma chips: All, To pay, To ship, Done', () => {
    expect(ORDER_FILTERS.map((f) => f.label)).toEqual(['All', 'To pay', 'To ship', 'Done']);
  });
  test('each chip maps to statuses', () => {
    expect(orderFilterStatuses('to-pay')).toEqual(['PENDING_APPROVAL', 'PENDING_PAYMENT']);
    expect(orderFilterStatuses('to-ship')).toEqual(['PAID', 'PROCESSING', 'OUT_FOR_DELIVERY']);
    expect(orderFilterStatuses('done')).toEqual(['DELIVERED', 'CANCELED', 'REFUNDED', 'DISPUTED']);
    expect(orderFilterStatuses('all')).toBeNull();
  });
});

describe('nextAction', () => {
  test('moves a paid order along the delivery path', () => {
    expect(nextAction('PAID')).toEqual({ label: 'Mark as packed', status: 'PROCESSING' });
    expect(nextAction('PROCESSING')).toEqual({ label: 'Mark as out for delivery', status: 'OUT_FOR_DELIVERY' });
    expect(nextAction('OUT_FOR_DELIVERY')).toEqual({ label: 'Mark as delivered', status: 'DELIVERED' });
  });
  test('nothing to do once delivered or before payment', () => {
    expect(nextAction('DELIVERED')).toBeNull();
    expect(nextAction('PENDING_PAYMENT')).toBeNull();
  });
});

describe('deliverySteps', () => {
  test('marks the current step', () => {
    expect(deliverySteps('OUT_FOR_DELIVERY')).toEqual([
      { label: 'Packed', state: 'done' },
      { label: 'Out for delivery', state: 'current' },
      { label: 'Delivered', state: 'todo' },
    ]);
    expect(deliverySteps('PAID').every((s) => s.state === 'todo')).toBe(true);
    expect(deliverySteps('DELIVERED').at(-1)).toEqual({ label: 'Delivered', state: 'current' });
  });
});

test('isAfterPayout uses 24 hours from payment', () => {
  const now = Date.parse('2026-12-07T12:00:00Z');
  expect(isAfterPayout('2026-12-06T13:00:00Z', now)).toBe(false);
  expect(isAfterPayout('2026-12-06T11:00:00Z', now)).toBe(true);
  expect(isAfterPayout(null, now)).toBe(false);
});
test('paid orders on their way still read Paid in the list', () => {
  expect(orderBadge('OUT_FOR_DELIVERY').label).toBe('Paid');
});
