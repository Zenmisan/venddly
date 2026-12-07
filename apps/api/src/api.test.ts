import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { FastifyInstance } from 'fastify';
import { validateUploadRequest } from './lib/r2';

let app: FastifyInstance;

beforeAll(async () => {
  process.env['DATABASE_URL'] ||= 'postgresql://postgres:postgres@127.0.0.1:5432/venddly';
  process.env['PAYSTACK_WEBHOOK_SECRET'] = 'test_webhook_secret_venddly';
  const { createServer } = await import('./index');
  app = await createServer();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe('Venddly Fastify API contract & security tests', () => {
  test('GET /health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe('ok');
    expect(body.name).toBe('Venddly API');
  });

  test('GET /api/v1/billing/plans returns all 5 tiers, PAYG without percentage bar, and credit packages', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/billing/plans' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.plans).toHaveLength(5);
    const payg = body.plans.find((p: { tier: string }) => p.tier === 'PAYG');
    expect(payg.showsPercentageBar).toBe(false);
    expect(body.creditPackages.length).toBeGreaterThanOrEqual(3);
    expect(body.creditExpiryDays).toBe(90);
  });

  test('GET /api/v1/banks returns Nigerian banks list', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/banks' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.items.length).toBeGreaterThanOrEqual(5);
    expect(body.items[0]).toHaveProperty('code');
    expect(body.items[0]).toHaveProperty('name');
  });

  test('GET /api/v1/me blocks unauthenticated callers', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/me' });
    expect([401, 503]).toContain(res.statusCode);
  });

  test('POST /api/v1/webhooks/paystack rejects missing or tampered HMAC-SHA512 signature', async () => {
    const payload = JSON.stringify({ event: 'charge.success', data: { reference: 'VND-TEST' } });

    const missingSig = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/paystack',
      headers: { 'content-type': 'application/json' },
      payload,
    });
    expect(missingSig.statusCode).toBe(401);

    const badSig = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/paystack',
      headers: { 'content-type': 'application/json', 'x-paystack-signature': 'deadbeef' },
      payload,
    });
    expect(badSig.statusCode).toBe(401);

    const validSig = createHmac('sha512', 'test_webhook_secret_venddly').update(payload).digest('hex');
    const tamperedRes = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/paystack',
      headers: { 'content-type': 'application/json', 'x-paystack-signature': validSig },
      payload: JSON.stringify({ event: 'noop.test', data: {} }),
    });
    expect(tamperedRes.statusCode).toBe(401);

    const noopPayload = JSON.stringify({ event: 'noop.test', data: {} });
    const noopSig = createHmac('sha512', 'test_webhook_secret_venddly').update(noopPayload).digest('hex');
    const verified = await app.inject({
      method: 'POST',
      url: '/api/v1/webhooks/paystack',
      headers: { 'content-type': 'application/json', 'x-paystack-signature': noopSig },
      payload: noopPayload,
    });
    expect(verified.statusCode).toBe(200);
    expect(verified.json()).toEqual({ received: true });
  });

  test('validateUploadRequest enforces image MIME types and 5 MB cap', () => {
    expect(validateUploadRequest('image/webp', 1024).ok).toBe(true);
    expect(validateUploadRequest('application/pdf', 1024).ok).toBe(false);
    expect(validateUploadRequest('image/jpeg', 6 * 1024 * 1024).ok).toBe(false);
  });
});
