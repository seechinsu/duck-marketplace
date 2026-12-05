// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '@/generated/prisma/client';
import DashboardPage from './page';

const { auth, currentUser, findUnique, createMany, notFound } = vi.hoisted(() => ({
  auth: vi.fn(),
  currentUser: vi.fn(),
  findUnique: vi.fn(),
  createMany: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));
// Mock only the Clerk and database boundaries, so the real identity helpers run.
vi.mock('@clerk/nextjs/server', () => ({ auth, currentUser }));
vi.mock('@/lib/db', () => ({ prisma: { user: { findUnique, createMany } } }));
vi.mock('next/navigation', () => ({ notFound }));

const clerkId = 'user_buyer';
const now = new Date('2026-12-01T10:00:00Z');
// Snapshot stored before the profile edit; no user.updated webhook has arrived since.
const stored: User = {
  id: 'local-buyer',
  clerkId,
  name: 'Stale Name',
  email: 'stale@example.test',
  avatar: 'https://example.test/avatar',
  role: 'USER',
  clerkUpdatedAt: now,
  deletedAt: null,
  createdAt: now,
  updatedAt: now,
};
const live = {
  id: clerkId,
  firstName: 'Edited',
  lastName: 'Buyer',
  primaryEmailAddress: { emailAddress: 'edited@example.test' },
  imageUrl: stored.avatar,
  publicMetadata: {},
  updatedAt: now.getTime() + 60_000,
};
const other = {
  ...live,
  id: 'user_other',
  firstName: 'Other',
  lastName: 'Account',
  primaryEmailAddress: { emailAddress: 'other@example.test' },
};

beforeEach(() => {
  vi.resetAllMocks();
  auth.mockResolvedValue({ userId: clerkId });
  findUnique.mockResolvedValue(stored);
  currentUser.mockResolvedValue(live);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function expectNoStaleOrForeignData() {
  for (const text of ['Stale Name', 'stale@example.test', 'Other Account', 'other@example.test']) {
    expect(screen.queryByText(text)).not.toBeInTheDocument();
  }
}

describe('DashboardPage', () => {
  it('shows the live Clerk name and email after a profile edit without a webhook', async () => {
    render(await DashboardPage());

    expect(screen.getByText('Edited Buyer')).toBeInTheDocument();
    expect(screen.getByText('edited@example.test')).toBeInTheDocument();
    expect(screen.getByText(clerkId)).toBeInTheDocument();
    expect(screen.queryByText('Profile unavailable')).not.toBeInTheDocument();
    expectNoStaleOrForeignData();
  });

  it.each([
    ['Clerk is unreachable', () => currentUser.mockRejectedValue(new Error('Clerk unavailable'))],
    ['the Clerk profile is absent', () => currentUser.mockResolvedValue(null)],
    ['the Clerk profile is another account', () => currentUser.mockResolvedValue(other)],
  ])('shows "Profile unavailable" when %s', async (_, arrange) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    arrange();

    render(await DashboardPage());

    expect(screen.getByText('Profile unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Edited Buyer')).not.toBeInTheDocument();
    expectNoStaleOrForeignData();
  });

  it('returns not found for a deleted user without contacting Clerk', async () => {
    findUnique.mockResolvedValue({ ...stored, deletedAt: now });

    await expect(DashboardPage()).rejects.toThrow('NEXT_NOT_FOUND');
    expect(currentUser).not.toHaveBeenCalled();
  });

  it('links Manage Profile to /user-profile and disables View Orders as coming soon', async () => {
    render(await DashboardPage());

    expect(screen.getByRole('link', { name: 'Manage Profile' })).toHaveAttribute(
      'href',
      '/user-profile',
    );
    expect(screen.getByRole('button', { name: /view orders.*coming soon/i })).toBeDisabled();
  });
});
