import { describe, expect, test } from 'bun:test';
import { createApiClient } from './client';
import { getHome, getMe, getPublicOrder, getStatusStrip } from './endpoints';
import { createMockFetch } from './mock';

const api = createApiClient({ fetchImpl: createMockFetch({ latencyMs: 0 }) });

describe('mock adapter returns contract-shaped data', () => {
  test('GET /me returns the user and their stores', async () => {
    const me = await getMe(api);
    expect(typeof me.user.id).toBe('string');
    expect(me.stores.length).toBeGreaterThan(0);
    expect(me.stores[0]!.role).toBe('OWNER');
  });

  test('status strip and home use integer kobo and plain counts', async () => {
    const me = await getMe(api);
    const storeId = me.stores[0]!.id;
    const strip = await getStatusStrip(api, storeId);
    const home = await getHome(api, storeId);
    expect(strip.whatsappStatus).toBe('CONNECTED');
    expect(Number.isInteger(home.todaySalesKobo)).toBe(true);
    expect(Array.isArray(home.needsYou)).toBe(true);
  });

  test('public order tracking says who sold it', async () => {
    const order = await getPublicOrder(api, 'demo-token');
    expect(order.soldByLabel).toBe(`Sold by ${order.storeName} · Payments processed by Paystack`);
    expect(order.totalKobo).toBe(order.subtotalKobo + order.deliveryFeeKobo);
  });

  test('unknown routes return the contract 404 error shape', async () => {
    const error = await api.get('/nope').catch((e: unknown) => e);
    expect((error as { code: string }).code).toBe('NOT_FOUND');
  });
});
