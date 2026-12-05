import 'server-only';
import { auth, currentUser } from '@clerk/nextjs/server';
import { Role, type User } from '@/generated/prisma/client';
import { prisma } from '@/lib/db';

type ClerkUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
export type ClerkProfile = ReturnType<typeof clerkProfile>;

// Use only Clerk public metadata (server-writeable), never unsafe metadata.
export function clerkProfile({
  firstName,
  lastName,
  email,
  avatar,
  role,
}: {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  avatar: string;
  role: unknown;
}) {
  const metadataRole = typeof role === 'string' ? role.toUpperCase() : null;
  return {
    name: [firstName, lastName].filter(Boolean).join(' ') || null,
    email,
    avatar,
    role: metadataRole === Role.ADMIN || metadataRole === Role.SELLER ? metadataRole : Role.USER,
  };
}

function profileOf(clerkUser: ClerkUser): ClerkProfile {
  return clerkProfile({
    firstName: clerkUser.firstName,
    lastName: clerkUser.lastName,
    email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
    avatar: clerkUser.imageUrl,
    role: clerkUser.publicMetadata.role,
  });
}

/**
 * The active local user for this request's Clerk session, provisioned on first use.
 * `role` and profile fields are a cached snapshot: never authorize with them (use `hasRole`).
 */
export async function getCurrentUser(): Promise<User | null> {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (user) return user.deletedAt ? null : user;

  // Provision on first use, even if webhooks are disabled or haven't arrived yet.
  const profile = await currentUser();
  if (!profile || profile.id !== clerkId) return null;

  await prisma.user.createMany({
    data: { clerkId, clerkUpdatedAt: new Date(profile.updatedAt), ...profileOf(profile) },
    // A concurrent request, sync event, or deletion may already own this ID. Never overwrite it.
    skipDuplicates: true,
  });
  return prisma.user.findUnique({ where: { clerkId, deletedAt: null } });
}

/**
 * The current Clerk profile of an active local user, read from Clerk's Backend API for this
 * request. Null when Clerk can't be reached, the session has no profile, or the profile belongs to
 * a different Clerk ID; callers must then show neither stale nor another account's data.
 */
export async function getLiveProfile(user: User): Promise<ClerkProfile | null> {
  if (user.deletedAt) return null;

  let clerkUser: ClerkUser | null;
  try {
    clerkUser = await currentUser();
  } catch (error) {
    console.error('Failed to load the Clerk profile', error);
    return null;
  }
  return clerkUser?.id === user.clerkId ? profileOf(clerkUser) : null;
}

/**
 * Whether this request's user holds one of `allowedRoles` right now. The role comes only from the
 * live Clerk public metadata (never the cached DB role, unsafe metadata, or session claims), and
 * the session must map to an active local user. Any failure denies access.
 */
export async function hasRole(...allowedRoles: Role[]): Promise<boolean> {
  try {
    const user = await getCurrentUser();
    const profile = user && (await getLiveProfile(user));
    return !!profile && allowedRoles.includes(profile.role);
  } catch (error) {
    console.error('Role check failed; denying access', error);
    return false;
  }
}
