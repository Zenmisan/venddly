import { prisma } from './client';

/**
 * Ensures a Neon Auth user exists in `public.users` (`User`) before any FK write.
 * `id` is ALWAYS explicitly copied from Neon Auth's verified session (`neon_auth.user.id`).
 */
export async function syncAuthUser(params: {
  id: string;
  email: string;
  name?: string | null;
  phoneNumber?: string | null;
  avatarUrl?: string | null;
}) {
  if (!params.id || !params.email) {
    throw new Error('syncAuthUser requires an explicit Neon Auth user id and email');
  }

  return prisma.user.upsert({
    where: { id: params.id },
    update: {
      email: params.email,
      ...(params.name !== undefined ? { name: params.name } : {}),
      ...(params.phoneNumber !== undefined ? { phoneNumber: params.phoneNumber } : {}),
      ...(params.avatarUrl !== undefined ? { avatarUrl: params.avatarUrl } : {}),
    },
    create: {
      id: params.id,
      email: params.email,
      name: params.name ?? null,
      phoneNumber: params.phoneNumber ?? null,
      avatarUrl: params.avatarUrl ?? null,
    },
  });
}

/**
 * Verifies that `userId` is a member of `storeId` and returns their RBAC membership.
 */
export async function requireStoreMembership(storeId: string, userId: string) {
  const membership = await prisma.storeMember.findUnique({
    where: { storeId_userId: { storeId, userId } },
  });

  if (!membership) {
    throw new Error('FORBIDDEN_STORE_ACCESS');
  }

  return membership;
}
