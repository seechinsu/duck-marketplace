import 'server-only';
import { auth, currentUser } from '@clerk/nextjs/server';
import { Role, type User } from '@/generated/prisma/client';
import { prisma } from '@/lib/db';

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

export async function getCurrentUser(): Promise<User | null> {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (user) return user.deletedAt ? null : user;

  // Provision on first use, even if webhooks are disabled or haven't arrived yet.
  const profile = await currentUser();
  if (!profile || profile.id !== clerkId) return null;

  await prisma.user.createMany({
    data: {
      clerkId,
      clerkUpdatedAt: new Date(profile.updatedAt),
      ...clerkProfile({
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.primaryEmailAddress?.emailAddress ?? null,
        avatar: profile.imageUrl,
        role: profile.publicMetadata.role,
      }),
    },
    // A concurrent request, sync event, or deletion may already own this ID. Never overwrite it.
    skipDuplicates: true,
  });
  return prisma.user.findUnique({ where: { clerkId, deletedAt: null } });
}

export function hasRole(user: User | null, ...allowedRoles: Role[]): boolean {
  return !!user && !user.deletedAt && allowedRoles.includes(user.role);
}
