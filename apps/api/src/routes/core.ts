import type { FastifyInstance } from 'fastify';
import { prisma } from '@venddly/db';
import {
  CURRENT_LEGAL_VERSIONS,
  recordConsentSchema,
  updateMeSchema,
  type ConsentDocumentType,
  type MeResponse,
  type PendingConsentDto,
} from '@venddly/shared';
import { requireAuth } from '../middleware/auth';

export async function registerCoreRoutes(app: FastifyInstance) {
  app.get('/health', async () => ({
    name: 'Venddly API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  }));

  // Neon Auth catch-all proxy
  app.route({
    method: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    url: '/api/auth/*',
    async handler(request, reply) {
      const base = process.env['NEON_AUTH_BASE_URL'];
      if (!base) {
        return reply.status(503).send({ error: { code: 'AUTH_NOT_CONFIGURED', message: 'NEON_AUTH_BASE_URL is not set.' } });
      }
      const subPath = request.url.replace(/^\/api\/auth/, '');
      const targetUrl = `${base.replace(/\/$/, '')}${subPath}`;

      const forwardHeaders: Record<string, string> = {};
      if (request.headers.cookie) forwardHeaders['cookie'] = request.headers.cookie;
      if (request.headers.authorization) forwardHeaders['authorization'] = request.headers.authorization;
      if (request.headers['content-type']) forwardHeaders['content-type'] = String(request.headers['content-type']);

      const upstream = await fetch(targetUrl, {
        method: request.method,
        headers: forwardHeaders,
        ...(['POST', 'PUT', 'PATCH'].includes(request.method) && request.body
          ? { body: typeof request.body === 'string' ? request.body : JSON.stringify(request.body) }
          : {}),
      });

      reply.status(upstream.status);
      upstream.headers.forEach((value, key) => {
        if (key.toLowerCase() !== 'transfer-encoding') {
          reply.header(key, value);
        }
      });
      return reply.send(await upstream.text());
    },
  });

  app.get('/api/v1/me', async (request, reply): Promise<MeResponse | undefined> => {
    const authUser = await requireAuth(request, reply);
    if (!authUser) return;

    const [dbUser, memberships, acceptedLogs] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: authUser.id },
        select: { id: true, email: true, name: true, phoneNumber: true, marketingOptIn: true },
      }),
      prisma.storeMember.findMany({
        where: { userId: authUser.id },
        include: {
          store: { select: { id: true, name: true, slug: true, isLive: true, onboardingStep: true } },
        },
      }),
      prisma.consentLog.findMany({
        where: { userId: authUser.id },
        select: { documentType: true, documentVersion: true },
      }),
    ]);

    const acceptedSet = new Set(acceptedLogs.map((l) => `${l.documentType}:${l.documentVersion}`));
    const pendingConsents: PendingConsentDto[] = [];
    for (const [docType, requiredVersion] of Object.entries(CURRENT_LEGAL_VERSIONS)) {
      if (requiredVersion && !acceptedSet.has(`${docType}:${requiredVersion}`)) {
        pendingConsents.push({
          documentType: docType as ConsentDocumentType,
          requiredVersion,
        });
      }
    }

    return {
      user: dbUser,
      stores: memberships.map((m) => ({
        id: m.store.id,
        name: m.store.name,
        slug: m.store.slug,
        role: m.role,
        isLive: m.store.isLive,
        onboardingStep: m.store.onboardingStep,
      })),
      pendingConsents,
    };
  });

  app.patch('/api/v1/me', async (request, reply) => {
    const authUser = await requireAuth(request, reply);
    if (!authUser) return;

    const parsed = updateMeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid profile update.', fieldErrors: parsed.error.flatten().fieldErrors },
      });
    }

    const updated = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.phoneNumber !== undefined ? { phoneNumber: parsed.data.phoneNumber } : {}),
        ...(parsed.data.marketingOptIn !== undefined ? { marketingOptIn: parsed.data.marketingOptIn } : {}),
      },
      select: { id: true, email: true, name: true, phoneNumber: true, marketingOptIn: true },
    });

    return { user: updated };
  });

  // Append-only 6-year Legal Consent Log (Legal Pack Part 8)
  app.post('/api/v1/consents', async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const parsed = recordConsentSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid consent payload.', fieldErrors: parsed.error.flatten().fieldErrors },
      });
    }

    if (parsed.data.storeId) {
      const membership = await prisma.storeMember.findFirst({
        where: { userId: user.id, storeId: parsed.data.storeId },
        select: { id: true },
      });
      if (!membership) {
        return reply.status(403).send({
          error: { code: 'FORBIDDEN', message: 'You do not belong to the specified store.' },
        });
      }
    }

    const log = await prisma.consentLog.create({
      data: {
        userId: user.id,
        storeId: parsed.data.storeId ?? null,
        personName: user.name || user.email,
        documentType: parsed.data.documentType,
        documentVersion: parsed.data.documentVersion,
        screenName: parsed.data.screenName,
        wordingShown: parsed.data.wordingShown,
        ipAddress: request.ip,
        userAgent: String(request.headers['user-agent'] || ''),
      },
    });

    return { id: log.id, acceptedAtUtc: log.acceptedAtUtc.toISOString() };
  });

  app.post('/api/v1/push-tokens', async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const { token, platform } = (request.body ?? {}) as { token?: string; platform?: string };
    if (!token || !platform || !['IOS', 'ANDROID', 'WEB'].includes(platform)) {
      return reply.status(400).send({ error: { code: 'VALIDATION_ERROR', message: 'Valid token and platform are required.' } });
    }

    await prisma.pushToken.upsert({
      where: { token },
      update: { userId: user.id, platform },
      create: { userId: user.id, token, platform },
    });
    return { ok: true };
  });
}
