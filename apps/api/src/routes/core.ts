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
import { sendEmail } from '../lib/mailer';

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
      if (request.headers.origin) forwardHeaders['origin'] = String(request.headers.origin);
      if (request.headers.referer) forwardHeaders['referer'] = String(request.headers.referer);
      if (request.headers['user-agent']) forwardHeaders['user-agent'] = String(request.headers['user-agent']);
      const forwardedFor = request.headers['x-forwarded-for']
        ? String(request.headers['x-forwarded-for'])
        : request.ip;
      if (forwardedFor) forwardHeaders['x-forwarded-for'] = forwardedFor;

      const upstream = await fetch(targetUrl, {
        method: request.method,
        headers: forwardHeaders,
        ...(['POST', 'PUT', 'PATCH'].includes(request.method) && request.body
          ? { body: typeof request.body === 'string' ? request.body : JSON.stringify(request.body) }
          : {}),
      });

      reply.status(upstream.status);
      const isProd = process.env['NODE_ENV'] === 'production';
      const setCookies =
        typeof upstream.headers.getSetCookie === 'function' ? upstream.headers.getSetCookie() : [];

      upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (lower === 'transfer-encoding' || lower === 'set-cookie') return;
        reply.header(key, value);
      });

      if (setCookies.length > 0) {
        const rewritten = setCookies.map((cookie) => {
          let c = cookie.replace(/;\s*Domain=[^;]+/gi, '');
          if (isProd) {
            c = c.replace(/;\s*SameSite=[^;]+/gi, '');
            if (!/;\s*Secure\b/i.test(c)) c += '; Secure';
            c += '; SameSite=None';
          }
          return c;
        });
        reply.header('set-cookie', rewritten);
      }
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

  // Privacy Policy Section 8: Download my data (30-day fulfillment)
  app.post('/api/v1/me/data-export', async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const requestId = `exp_${Date.now().toString(36)}`;
    const owned = await prisma.storeMember.findFirst({ where: { userId: user.id, role: 'OWNER' }, select: { storeId: true } });
    if (owned) {
      await prisma.notification.create({
        data: {
          storeId: owned.storeId,
          userId: user.id,
          type: 'DATA_EXPORT_REQUESTED',
          title: 'Data export requested',
          body: 'We received your request and will email your copy within 30 days.',
          dataJson: { requestId, email: user.email },
        },
      });
    }

    await sendEmail({
      to: user.email,
      subject: 'Venddly data export request received',
      text: `Hi ${user.name || 'there'},\n\nWe received your data export request (${requestId}). We will prepare and send your export within 30 days as set out in our Privacy Policy.\n\nVenddly`,
    }).catch(() => {});

    return reply.status(202).send({ requestId });
  });

  // Privacy Policy Section 8: Delete my account (stops AI, cancels plans, 30-day retention)
  app.post('/api/v1/me/deletion-request', async (request, reply) => {
    const user = await requireAuth(request, reply);
    if (!user) return;

    const requestId = `del_${Date.now().toString(36)}`;
    const ownedStores = await prisma.storeMember.findMany({
      where: { userId: user.id, role: 'OWNER' },
      select: { storeId: true },
    });
    const storeIds = ownedStores.map((m) => m.storeId);

    if (storeIds.length > 0) {
      await prisma.$transaction([
        prisma.store.updateMany({
          where: { id: { in: storeIds } },
          data: { isLive: false },
        }),
        prisma.subscription.updateMany({
          where: { storeId: { in: storeIds } },
          data: { autoRenew: false, cancelAtPeriodEnd: true },
        }),
        prisma.notification.create({
          data: {
            storeId: storeIds[0]!,
            userId: user.id,
            type: 'ACCOUNT_DELETION_REQUESTED',
            title: 'Account deletion requested',
            body: 'AI has been paused and active plans set not to renew. Your data will be deleted after 30 days.',
            dataJson: { requestId, email: user.email },
          },
        }),
      ]);
    }

    await sendEmail({
      to: user.email,
      subject: 'Venddly account deletion request received',
      text: `Hi ${user.name || 'there'},\n\nWe received your account deletion request (${requestId}). Your store AI has been turned off and active subscriptions will not renew. Your data will be deleted after 30 days (any outstanding balance owed remains due).\n\nVenddly`,
    }).catch(() => {});

    return reply.status(202).send({ requestId });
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
