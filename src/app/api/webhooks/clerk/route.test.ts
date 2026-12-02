import { createHmac, randomBytes } from 'node:crypto';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const { env, createMany, updateMany, transaction } = vi.hoisted(() => ({
  env: { CLERK_WEBHOOK_SIGNING_SECRET: undefined as string | undefined },
  createMany: vi.fn(),
  updateMany: vi.fn(),
  transaction: vi.fn(),
}));
vi.mock('@/env', () => ({ env }));
vi.mock('@/lib/db', () => ({
  prisma: { user: { createMany, updateMany }, $transaction: transaction },
}));

const endpoint = 'http://localhost/api/webhooks/clerk';
const clerkId = 'user_example';
const updatedAt = new Date('2026-12-01T10:00:00Z');
const signingMaterial = randomBytes(32);
const user = {
  id: clerkId,
  first_name: 'Ava',
  last_name: 'Mallard',
  image_url: 'https://example.test/avatar',
  primary_email_address_id: 'primary',
  email_addresses: [
    { id: 'secondary', email_address: 'secondary@example.test' },
    { id: 'primary', email_address: 'primary@example.test' },
  ],
  public_metadata: { role: 'admin' },
  unsafe_metadata: { role: 'seller' },
  updated_at: updatedAt.getTime(),
};

function signedRequest(type: string, data: object, tamper = false) {
  const timestamp = Math.floor(Date.now() / 1000);
  const id = 'msg_fixture';
  const body = JSON.stringify({ type, data });
  const mac = createHmac('sha256', signingMaterial).update(`${id}.${timestamp}.${body}`);
  return new NextRequest(endpoint, {
    method: 'POST',
    headers: {
      'svix-id': id,
      'svix-timestamp': String(timestamp),
      'svix-signature': `v1,${mac.digest('base64')}`,
    },
    body: tamper ? body.replace(clerkId, 'user_other') : body,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  env.CLERK_WEBHOOK_SIGNING_SECRET = `whsec_${signingMaterial.toString('base64')}`;
  createMany.mockReturnValue('insert');
  updateMany.mockReturnValue('update');
});

describe('Clerk webhook', () => {
  it('rejects unsigned or tampered requests without writing to the DB', async () => {
    const unsigned = new NextRequest(endpoint, { method: 'POST' });
    expect((await POST(unsigned)).status).toBe(400);
    expect((await POST(signedRequest('user.created', user, true))).status).toBe(400);
    expect(createMany).not.toHaveBeenCalled();
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('fails only when called if signing is not configured', async () => {
    env.CLERK_WEBHOOK_SIGNING_SECRET = undefined;
    await expect(POST(signedRequest('user.created', user))).rejects.toThrow('not configured');
    expect(transaction).not.toHaveBeenCalled();
  });

  it.each(['user.created', 'user.updated'])(
    'syncs %s without applying duplicate or stale snapshots',
    async (type) => {
      const profile = {
        name: 'Ava Mallard',
        email: 'primary@example.test',
        avatar: user.image_url,
        role: 'ADMIN',
        clerkUpdatedAt: updatedAt,
      };

      expect((await POST(signedRequest(type, user))).status).toBe(204);
      expect(createMany).toHaveBeenCalledExactlyOnceWith({
        data: { clerkId, ...profile },
        skipDuplicates: true,
      });
      expect(updateMany).toHaveBeenCalledExactlyOnceWith({
        where: {
          clerkId,
          deletedAt: null,
          OR: [{ clerkUpdatedAt: null }, { clerkUpdatedAt: { lt: updatedAt } }],
        },
        data: profile,
      });
      expect(transaction).toHaveBeenCalledExactlyOnceWith(['insert', 'update']);
    },
  );

  it('handles deletion by tombstoning the Clerk ID without deleting related records', async () => {
    expect((await POST(signedRequest('user.deleted', { id: clerkId, deleted: true }))).status).toBe(
      204,
    );
    expect(createMany).toHaveBeenCalledExactlyOnceWith({
      data: { clerkId, deletedAt: expect.any(Date) },
      skipDuplicates: true,
    });
    expect(updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { clerkId, deletedAt: null },
      data: { deletedAt: expect.any(Date), role: 'USER' },
    });
    expect(transaction).toHaveBeenCalledExactlyOnceWith(['insert', 'update']);
  });

  it('acknowledges unrelated verified events without writing to the DB', async () => {
    expect((await POST(signedRequest('session.created', { id: 'sess_example' }))).status).toBe(204);
    expect(transaction).not.toHaveBeenCalled();
  });

  it('does not acknowledge a sync that fails, allowing Clerk to retry', async () => {
    transaction.mockRejectedValue(new Error('Database unavailable'));
    await expect(POST(signedRequest('user.updated', user))).rejects.toThrow('Database unavailable');
  });
});
