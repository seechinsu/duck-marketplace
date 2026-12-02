import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/generated/prisma/client';
import { getCurrentUser, hasRole } from './identity';

const { auth, currentUser, findUnique, createMany } = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  findUnique: vi.fn(),
  createMany: vi.fn(),
}));
vi.mock('@clerk/nextjs/server', () => ({ auth, currentUser }));
vi.mock('@/lib/db', () => ({ prisma: { user: { findUnique, createMany } } }));

const clerkId = 'user_seller';
const now = new Date('2026-12-01T10:00:00Z');
const user: User = {
  id: 'local-seller',
  clerkId,
  name: 'Sample Seller',
  email: 'primary@example.test',
  avatar: 'https://example.test/avatar',
  role: 'SELLER',
  clerkUpdatedAt: now,
  deletedAt: null,
  createdAt: now,
  updatedAt: now,
};
const clerkUser = {
  id: clerkId,
  firstName: 'Sample',
  lastName: 'Seller',
  primaryEmailAddress: { emailAddress: user.email },
  imageUrl: user.avatar,
  publicMetadata: { role: 'seller' },
  unsafeMetadata: { role: 'admin' },
  updatedAt: now.getTime(),
};

beforeEach(() => {
  vi.resetAllMocks();
  auth.mockResolvedValue({ userId: clerkId });
  findUnique.mockResolvedValue(null);
  currentUser.mockResolvedValue(clerkUser);
});

describe('getCurrentUser', () => {
  it('does not look up or provision a user without a session', async () => {
    auth.mockResolvedValue({ userId: null });

    expect(await getCurrentUser()).toBeNull();
    expect(findUnique).not.toHaveBeenCalled();
    expect(currentUser).not.toHaveBeenCalled();
    expect(createMany).not.toHaveBeenCalled();
  });

  it('resolves a synced user by Clerk ID without fetching the Clerk profile', async () => {
    findUnique.mockResolvedValue(user);

    expect(await getCurrentUser()).toBe(user);
    expect(findUnique).toHaveBeenCalledExactlyOnceWith({ where: { clerkId } });
    expect(currentUser).not.toHaveBeenCalled();
  });

  it('refuses a soft-deleted user without provisioning again', async () => {
    findUnique.mockResolvedValue({ ...user, deletedAt: now });

    expect(await getCurrentUser()).toBeNull();
    expect(currentUser).not.toHaveBeenCalled();
    expect(createMany).not.toHaveBeenCalled();
  });

  it('provisions a missing user from Clerk without overwriting concurrent sync', async () => {
    findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(user);

    expect(await getCurrentUser()).toBe(user);
    expect(createMany).toHaveBeenCalledExactlyOnceWith({
      data: {
        clerkId,
        clerkUpdatedAt: now,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: 'SELLER',
      },
      skipDuplicates: true,
    });
    expect(findUnique).toHaveBeenLastCalledWith({ where: { clerkId, deletedAt: null } });
  });

  it('defaults unrecognized metadata to USER and supports Clerk accounts without email', async () => {
    currentUser.mockResolvedValue({
      ...clerkUser,
      primaryEmailAddress: null,
      publicMetadata: { role: ['admin'] },
    });

    await getCurrentUser();
    expect(createMany).toHaveBeenCalledWith({
      data: expect.objectContaining({ email: null, role: 'USER' }),
      skipDuplicates: true,
    });
  });

  it.each([null, { ...clerkUser, id: 'user_other' }])(
    'does not provision when the profile is absent or does not belong to the session (%j)',
    async (profile) => {
      currentUser.mockResolvedValue(profile);

      expect(await getCurrentUser()).toBeNull();
      expect(createMany).not.toHaveBeenCalled();
    },
  );
});

it('checks allowed roles only for active users', () => {
  expect(hasRole(user, 'ADMIN', 'SELLER')).toBe(true);
  expect(hasRole(user, 'ADMIN')).toBe(false);
  expect(hasRole(null, 'SELLER')).toBe(false);
  expect(hasRole({ ...user, deletedAt: now }, 'SELLER')).toBe(false);
});
