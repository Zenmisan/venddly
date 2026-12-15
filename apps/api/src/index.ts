import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import compress from '@fastify/compress';
import multipart from '@fastify/multipart';
import websocket from '@fastify/websocket';
import { bootAllWorkers } from '@venddly/workers';
import { bootFleet } from '@venddly/fleet';
import { registerCoreRoutes } from './routes/core';
import { registerStoreRoutes } from './routes/stores';
import { registerCatalogRoutes } from './routes/catalog';
import { registerCommerceRoutes } from './routes/commerce';
import { registerMoneyAndPublicRoutes } from './routes/moneyAndPublic';
import { registerWebSocketRoutes } from './routes/ws';
import { registerAdminRoutes } from './routes/admin';

export async function createServer() {
  const app = Fastify({
    logger: { level: process.env['LOG_LEVEL'] || 'info' },
  });

  // Preserve raw JSON body for timing-safe Paystack HMAC-SHA512 webhook verification
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (req, body, done) => {
    const raw = typeof body === 'string' ? body : body.toString('utf8');
    req.rawBody = raw;
    try {
      done(null, raw ? JSON.parse(raw) : {});
    } catch (err) {
      done(err as Error, undefined);
    }
  });

  await app.register(helmet);
  await app.register(cors, {
    origin: true,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Store-Id', 'X-Neon-Client-Info'],
  });
  await app.register(compress);
  await app.register(multipart);
  await app.register(websocket);

  // Planned maintenance mode gate (returns 503 MAINTENANCE to trigger "Back in a few minutes" UI)
  app.addHook('onRequest', async (request, reply) => {
    if (process.env['MAINTENANCE_MODE'] !== 'true') return;
    if (request.url === '/health' || request.url.startsWith('/api/v1/webhooks/paystack')) return;
    return reply.status(503).send({
      error: {
        code: 'MAINTENANCE',
        message: 'Venddly is undergoing brief scheduled maintenance. Back in a few minutes.',
      },
    });
  });

  // Per-IP fixed-window rate limiter for public / unauthenticated endpoints
  const publicRateWindowMs = 60_000;
  const publicRateMax = Number(process.env['PUBLIC_RATE_LIMIT_PER_MIN'] || 120);
  const publicBuckets = new Map<string, { count: number; resetAt: number }>();

  app.addHook('onRequest', async (request, reply) => {
    const url = request.url;
    const isPublicLimited =
      url.startsWith('/api/v1/public/') ||
      url.startsWith('/api/v1/banks') ||
      url.startsWith('/api/v1/billing/plans');
    if (!isPublicLimited) return;

    const now = Date.now();
    const key = `${request.ip}:${url.split('?')[0]}`;
    const existing = publicBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      publicBuckets.set(key, { count: 1, resetAt: now + publicRateWindowMs });
      reply.header('X-RateLimit-Limit', String(publicRateMax));
      reply.header('X-RateLimit-Remaining', String(Math.max(0, publicRateMax - 1)));
      return;
    }

    existing.count += 1;
    reply.header('X-RateLimit-Limit', String(publicRateMax));
    reply.header('X-RateLimit-Remaining', String(Math.max(0, publicRateMax - existing.count)));
    if (existing.count > publicRateMax) {
      return reply.status(429).send({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please wait a minute and try again.',
        },
      });
    }
  });

  // Never leak raw Prisma / stack internals to browsers on 500s
  app.setErrorHandler((err, request, reply) => {
    const statusCode =
      typeof (err as { statusCode?: unknown }).statusCode === 'number' &&
      (err as { statusCode: number }).statusCode >= 400 &&
      (err as { statusCode: number }).statusCode < 500
        ? (err as { statusCode: number }).statusCode
        : 500;

    if (statusCode >= 500) {
      request.log.error({ err }, 'Unhandled server error');
      return reply.status(500).send({
        error: {
          code: 'INTERNAL_ERROR',
          message: 'Something went wrong on our side.',
        },
      });
    }

    return reply.status(statusCode).send({
      error: {
        code: (err as { code?: string }).code || 'BAD_REQUEST',
        message: err instanceof Error ? err.message : 'Invalid request.',
      },
    });
  });

  await registerCoreRoutes(app);
  await registerStoreRoutes(app);
  await registerCatalogRoutes(app);
  await registerCommerceRoutes(app);
  await registerMoneyAndPublicRoutes(app);
  await registerWebSocketRoutes(app);
  await registerAdminRoutes(app);

  return app;
}

async function main() {
  const mode = process.env['APP_MODE'] || 'all';
  const port = Number(process.env['PORT'] || 4000);

  if (mode === 'all' || mode === 'worker') {
    bootAllWorkers();
  }
  if (mode === 'all' || mode === 'fleet') {
    bootFleet().catch((err) => console.error('[Venddly] Fleet startup failed:', err));
  }
  if (mode === 'all' || mode === 'api') {
    const app = await createServer();
    await app.listen({ port, host: '0.0.0.0' });
    console.log(`[Venddly API] Listening on http://0.0.0.0:${port} (mode=${mode})`);
  }
}

if (import.meta.main) {
  main().catch((err) => {
    console.error('[Venddly] Fatal startup error:', err);
    process.exit(1);
  });
}
