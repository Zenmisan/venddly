import type { FastifyReply, FastifyRequest } from 'fastify';
import { prisma, syncAuthUser } from '@venddly/db';
import type { StoreRole } from '@venddly/shared';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthenticatedUser;
    rawBody?: string;
  }
}

/**
 * Verifies the caller's session against Neon Auth (`NEON_AUTH_BASE_URL`) and mirrors
 * `neon_auth.user.id` into `public.users` (`User`) via `syncAuthUser`.
 */
export async function requireAuth(request: FastifyRequest, reply: FastifyReply): Promise<AuthenticatedUser | null> {
  const neonAuthBase = process.env['NEON_AUTH_BASE_URL'];

  // Local test/dev bypass ONLY when explicitly enabled in non-production
  if (!neonAuthBase && process.env['NODE_ENV'] !== 'production' && request.headers['x-dev-user-id']) {
    const devId = String(request.headers['x-dev-user-id']);
    const devEmail = String(request.headers['x-dev-user-email'] || `${devId}@local.venddly.dev`);
    const devName = request.headers['x-dev-user-name'] ? String(request.headers['x-dev-user-name']) : 'Local Merchant';
    const user = await syncAuthUser({ id: devId, email: devEmail, name: devName });
    request.authUser = { id: user.id, email: user.email, name: user.name };
    return request.authUser;
  }

  if (!neonAuthBase) {
    reply.status(503).send({
      error: { code: 'AUTH_NOT_CONFIGURED', message: 'Authentication service is not configured.' },
    });
    return null;
  }

  try {
    const res = await fetch(`${neonAuthBase.replace(/\/$/, '')}/get-session`, {
      method: 'GET',
      headers: {
        ...(request.headers.cookie ? { cookie: request.headers.cookie } : {}),
        ...(request.headers.authorization ? { authorization: request.headers.authorization } : {}),
      },
    });

    if (!res.ok) {
      reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: 'Please sign in to continue.' } });
      return null;
    }

    const body = (await res.json()) as { user?: { id?: string; email?: string; name?: string | null } };
    if (!body.user?.id || !body.user?.email) {
      reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: 'Session expired. Please sign in again.' } });
      return null;
    }

    const synced = await syncAuthUser({
      id: body.user.id,
      email: body.user.email,
      name: body.user.name ?? null,
    });
    request.authUser = { id: synced.id, email: synced.email, name: synced.name };
    return request.authUser;
  } catch {
    reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: 'Could not verify your session.' } });
    return null;
  }
}

export async function requireStoreRole(
  request: FastifyRequest,
  reply: FastifyReply,
  storeId: string,
  allowedRoles: readonly StoreRole[] = ['OWNER', 'SALES_REP', 'INVENTORY_MANAGER'],
): Promise<{ user: AuthenticatedUser; role: StoreRole } | null> {
  const user = await requireAuth(request, reply);
  if (!user) return null;

  const membership = await prisma.storeMember.findUnique({
    where: { storeId_userId: { storeId, userId: user.id } },
  });

  if (!membership || !allowedRoles.includes(membership.role)) {
    reply.status(403).send({
      error: { code: 'FORBIDDEN_STORE_ACCESS', message: 'You do not have permission to access this store resource.' },
    });
    return null;
  }

  return { user, role: membership.role };
}
