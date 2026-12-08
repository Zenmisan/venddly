import { describe, expect, test } from 'bun:test';
import { groupByDay, notificationLink } from './notificationModel';

describe('notificationLink', () => {
  test('opens the thing the alert is about', () => {
    expect(notificationLink('HANDOFF', { conversationId: 'c1' })).toBe('/app/inbox/c1');
    expect(notificationLink('NEW_ORDER', { orderId: 'o1' })).toBe('/app/orders/o1');
    expect(notificationLink('DISPUTE', { orderId: 'o1', disputeId: 'd1' })).toBe('/app/orders/o1/disputes/d1');
    expect(notificationLink('LOW_STOCK', { productId: 'p1' })).toBe('/app/catalog/p1');
    expect(notificationLink('CREDIT_EXPIRY', null)).toBe('/app/plan');
    expect(notificationLink('SUBSCRIPTION_RENEWAL', {})).toBe('/app/plan/renewal');
    expect(notificationLink('WHATSAPP_DISCONNECTED', {})).toBe('/app/settings/whatsapp');
  });
  test('falls back to the area when the id is missing, or nothing for unknown types', () => {
    expect(notificationLink('HANDOFF', {})).toBe('/app/inbox');
    expect(notificationLink('NEW_ORDER', 'bad')).toBe('/app/orders');
    expect(notificationLink('SOMETHING_NEW', {})).toBeNull();
  });
});

test('groupByDay: Today, Yesterday, Earlier, newest first', () => {
  const now = new Date('2026-12-08T15:00:00');
  const items = [
    { id: 'a', createdAt: new Date('2026-12-08T09:00:00').toISOString() },
    { id: 'b', createdAt: new Date('2026-12-07T22:00:00').toISOString() },
    { id: 'c', createdAt: new Date('2026-12-01T10:00:00').toISOString() },
    { id: 'd', createdAt: new Date('2026-12-08T14:00:00').toISOString() },
  ];
  const g = groupByDay(items, now);
  expect(g.map((x) => x.label)).toEqual(['Today', 'Yesterday', 'Earlier']);
  expect(g[0]!.items.map((x) => x.id)).toEqual(['d', 'a']);
});
