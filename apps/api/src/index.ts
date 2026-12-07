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
  await app.register(cors, { origin: true, credentials: true });
  await app.register(compress);
  await app.register(multipart);
  await app.register(websocket);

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
