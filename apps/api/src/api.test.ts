import { createHmac } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { FastifyInstance } from 'fastify';
import { recordConsentSchema, updateMeSchema } from '@venddly/shared';
import { validateUploadRequest } from './lib/r2';
import { sanitizeDemoReply } from './routes/moneyAndPublic';

let app!: FastifyInstance;

beforeAll(async () => {
  process.env['DATABASE_URL'] ||= 'postgresql://postgres:postgres@127.0.0.1:5432/venddly';
  process.env['PAYSTACK_WEBHOOK_SECRET'] = 'test_webhook_secret_venddly';
  const { createServer } = await import('./index');
  app = await createServer();
  await app.ready();
}, 20_000);

afterAll(async () => {
  await app?.close();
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

  test('Public endpoints emit rate-limit headers', async () => {
    const res = await app!.inject({ method: 'GET', url: '/api/v1/billing/plans' });
    expect(res.statusCode).toBe(200);
    expect(Number(res.headers['x-ratelimit-limit'])).toBeGreaterThan(0);
    expect(Number(res.headers['x-ratelimit-remaining'])).toBeGreaterThanOrEqual(0);
  });

  test('Protected #16 and #17 endpoints reject unauthenticated callers', async () => {
    const storeId = '01950000-0000-7000-8000-000000000001';
    const convId = '01950000-0000-7000-8000-000000000002';

    const calls = await Promise.all([
      app!.inject({ method: 'PATCH', url: '/api/v1/me', payload: { marketingOptIn: true } }),
      app!.inject({ method: 'POST', url: `/api/v1/stores/${storeId}/conversations/${convId}/block` }),
      app!.inject({ method: 'GET', url: `/api/v1/stores/${storeId}/whatsapp/status` }),
      app!.inject({ method: 'POST', url: `/api/v1/stores/${storeId}/notification-preferences/test-email` }),
    ]);

    for (const res of calls) {
      expect(res.statusCode).toBe(401);
    }
  });

  test('Global error handler masks internal 500 errors without leaking stack or Prisma paths', async () => {
    const { createServer } = await import('./index');
    const fresh = await createServer();
    fresh.get('/__test-internal-error', async () => {
      throw new Error('PrismaClientKnownRequestError: relation "public.orders" at /app/secret/path.ts:42');
    });
    await fresh.ready();

    const res = await fresh.inject({ method: 'GET', url: '/__test-internal-error' });
    await fresh.close();

    expect(res.statusCode).toBe(500);
    const body = res.json();
    expect(body).toEqual({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on our side.',
      },
    });
    expect(JSON.stringify(body)).not.toContain('Prisma');
    expect(JSON.stringify(body)).not.toContain('/app/secret');
  });

  test('recordConsentSchema validates optional storeId UUID and updateMeSchema accepts marketingOptIn', () => {
    const badConsent = recordConsentSchema.safeParse({
      documentType: 'CONTACT_SYNC_CONSENT',
      screenName: 'protect-chats',
      wordingShown: 'Allow contact name sync',
      storeId: 'not-a-uuid',
    });
    expect(badConsent.success).toBe(false);

    const goodConsent = recordConsentSchema.safeParse({
      documentType: 'CONTACT_SYNC_CONSENT',
      screenName: 'protect-chats',
      wordingShown: 'Allow contact name sync',
      storeId: '01950000-0000-7000-8000-000000000001',
    });
    expect(goodConsent.success).toBe(true);

    const goodMe = updateMeSchema.safeParse({ name: 'Ada', marketingOptIn: true });
    expect(goodMe.success).toBe(true);
  });

  test('MAINTENANCE_MODE returns 503 MAINTENANCE on app routes while keeping /health alive', async () => {
    process.env['MAINTENANCE_MODE'] = 'true';
    try {
      const blocked = await app.inject({ method: 'GET', url: '/api/v1/billing/plans' });
      expect(blocked.statusCode).toBe(503);
      expect(blocked.json().error.code).toBe('MAINTENANCE');

      const health = await app.inject({ method: 'GET', url: '/health' });
      expect(health.statusCode).toBe(200);
    } finally {
      process.env['MAINTENANCE_MODE'] = 'false';
    }
  });

  test('Team invite preview returns 404 for unknown token and accept requires auth', async () => {
    const preview = await app.inject({ method: 'GET', url: '/api/v1/invites/inv_nonexistent' });
    expect(preview.statusCode).toBe(404);
    expect(preview.json().error.code).toBe('INVITE_NOT_FOUND');

    const accept = await app.inject({ method: 'POST', url: '/api/v1/invites/inv_nonexistent/accept' });
    expect(accept.statusCode).toBe(401);
  });

  test('POST /api/v1/public/demo-chat enforces 500-char limit and 10-turn cap', async () => {
    const tooLong = await app.inject({
      method: 'POST',
      url: '/api/v1/public/demo-chat',
      payload: { messages: [{ role: 'user', content: 'a'.repeat(501) }] },
    });
    expect(tooLong.statusCode).toBe(400);
    expect(tooLong.json().error.code).toBe('MESSAGE_TOO_LONG');

    const elevenTurns = Array.from({ length: 11 }, (_, i) => ({ role: 'user', content: `hi ${i}` }));
    const overLimit = await app.inject({
      method: 'POST',
      url: '/api/v1/public/demo-chat',
      payload: { messages: elevenTurns },
    });
    expect(overLimit.statusCode).toBe(429);
    expect(overLimit.json().error.code).toBe('DEMO_TURN_LIMIT');
  });

  test('sanitizeDemoReply strips fake URLs and emojis (#28)', () => {
    const cleaned = sanitizeDemoReply(
      'Welcome to GlowSkin Lagos 🌟 Here is your Paystack link: https://paystack.com/pay/glowskin-order-12345 ✨',
    );
    expect(cleaned).not.toContain('https://');
    expect(cleaned).not.toContain('paystack.com');
    expect(cleaned).not.toContain('🌟');
    expect(cleaned).not.toContain('✨');
  });

  test('CORS preflight allows PATCH and DELETE from https://venddly.web.app (#29)', async () => {
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/api/v1/me',
      headers: {
        origin: 'https://venddly.web.app',
        'access-control-request-method': 'PATCH',
        'access-control-request-headers': 'content-type,x-store-id,x-neon-client-info',
      },
    });
    expect(res.statusCode).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('https://venddly.web.app');
    expect(String(res.headers['access-control-allow-methods'])).toContain('PATCH');
    expect(String(res.headers['access-control-allow-methods'])).toContain('DELETE');
  });
});
