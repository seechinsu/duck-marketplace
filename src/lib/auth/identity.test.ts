import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/generated/prisma/client';
import { getCurrentUser, getLiveProfile, hasRole } from './identity';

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
const otherClerkUser = {
  ...clerkUser,
  id: 'user_other',
  firstName: 'Other',
  primaryEmailAddress: { emailAddress: 'other@example.test' },
  publicMetadata: { role: 'admin' },
};

function withMetadataRole(role: unknown) {
  currentUser.mockResolvedValue({ ...clerkUser, publicMetadata: { role } });
}

beforeEach(() => {
  vi.resetAllMocks();
  auth.mockResolvedValue({ userId: clerkId });
  findUnique.mockResolvedValue(null);
  currentUser.mockResolvedValue(clerkUser);
});

afterEach(() => {
  vi.restoreAllMocks();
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

describe('getLiveProfile', () => {
  it('reads name and email from Clerk, not the stored snapshot', async () => {
    currentUser.mockResolvedValue({
      ...clerkUser,
      firstName: 'Renamed',
      primaryEmailAddress: { emailAddress: 'changed@example.test' },
    });

    expect(await getLiveProfile(user)).toEqual({
      name: 'Renamed Seller',
      email: 'changed@example.test',
      avatar: user.avatar,
      role: 'SELLER',
    });
  });

  it.each([
    ['Clerk is unreachable', () => currentUser.mockRejectedValue(new Error('Clerk unavailable'))],
    ['the profile is absent', () => currentUser.mockResolvedValue(null)],
    ['the profile is another account', () => currentUser.mockResolvedValue(otherClerkUser)],
  ])('returns null when %s', async (_, arrange) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    arrange();

    expect(await getLiveProfile(user)).toBeNull();
  });

  it('returns null for a deleted user without contacting Clerk', async () => {
    expect(await getLiveProfile({ ...user, deletedAt: now })).toBeNull();
    expect(currentUser).not.toHaveBeenCalled();
  });
});

describe('hasRole', () => {
  beforeEach(() => {
    findUnique.mockResolvedValue(user);
  });

  it('grants the live Clerk role to the active matching user, read for this request', async () => {
    // The promotion webhook was missed, so the cached role is still USER.
    findUnique.mockResolvedValue({ ...user, role: 'USER' });
    currentUser.mockResolvedValue({ ...clerkUser, publicMetadata: { role: 'admin' } });

    expect(await hasRole('ADMIN')).toBe(true);
    expect(currentUser).toHaveBeenCalledOnce();
    expect(findUnique).toHaveBeenCalledExactlyOnceWith({ where: { clerkId } });
    expect(await hasRole('SELLER')).toBe(false);
  });

  it('provisions a first-time user and checks the live role', async () => {
    findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(user);

    expect(await hasRole('SELLER')).toBe(true);
    expect(createMany).toHaveBeenCalledOnce();
  });

  it.each(['SELLER', 'ADMIN'] as const)(
    'denies a cached %s role after a missed demotion webhook',
    async (role) => {
      findUnique.mockResolvedValue({ ...user, role });
      currentUser.mockResolvedValue({ ...clerkUser, publicMetadata: {} });

      expect(await hasRole('SELLER', 'ADMIN')).toBe(false);
      expect(await hasRole('USER')).toBe(true);
    },
  );

  it('ignores unsafe metadata and session claims', async () => {
    auth.mockResolvedValue({
      userId: clerkId,
      sessionClaims: { role: 'admin', metadata: { role: 'admin' } },
    });
    findUnique.mockResolvedValue({ ...user, role: 'ADMIN' });
    currentUser.mockResolvedValue({
      ...clerkUser,
      publicMetadata: {},
      unsafeMetadata: { role: 'admin' },
    });

    expect(await hasRole('ADMIN', 'SELLER')).toBe(false);
  });

  it.each([
    ['Clerk is unreachable', () => currentUser.mockRejectedValue(new Error('Clerk unavailable'))],
    ['the Clerk profile is absent', () => currentUser.mockResolvedValue(null)],
    ['the Clerk profile is another account', () => currentUser.mockResolvedValue(otherClerkUser)],
    ['the metadata role is not a string', () => withMetadataRole(['admin'])],
    ['the metadata role is unknown', () => withMetadataRole('superadmin')],
    ['the database is unreachable', () => findUnique.mockRejectedValue(new Error('DB down'))],
  ])('denies elevated access when %s', async (_, arrange) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    // The cached role would allow access if it were trusted.
    findUnique.mockResolvedValue({ ...user, role: 'ADMIN' });
    arrange();

    expect(await hasRole('ADMIN', 'SELLER')).toBe(false);
  });

  it('denies a deleted user without contacting Clerk', async () => {
    findUnique.mockResolvedValue({ ...user, role: 'ADMIN', deletedAt: now });
    currentUser.mockResolvedValue({ ...clerkUser, publicMetadata: { role: 'admin' } });

    expect(await hasRole('ADMIN', 'SELLER', 'USER')).toBe(false);
    expect(currentUser).not.toHaveBeenCalled();
  });

  it('denies a Clerk ID that was tombstoned before first use', async () => {
    // createMany skips the existing tombstone, and the active-row lookup finds nothing.
    findUnique.mockResolvedValue(null);
    currentUser.mockResolvedValue({ ...clerkUser, publicMetadata: { role: 'admin' } });

    expect(await hasRole('ADMIN')).toBe(false);
  });

  it('denies a request without a session', async () => {
    auth.mockResolvedValue({ userId: null });

    expect(await hasRole('USER')).toBe(false);
    expect(currentUser).not.toHaveBeenCalled();
  });
});
