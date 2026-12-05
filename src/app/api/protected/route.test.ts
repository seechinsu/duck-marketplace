import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Role, type User } from '@/generated/prisma/client';
import { GET, POST } from './route';

const { getCurrentUser, getLiveProfile } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getLiveProfile: vi.fn(),
}));
vi.mock('@/lib/auth/identity', () => ({ getCurrentUser, getLiveProfile }));

const now = new Date('2026-12-01T10:00:00.000Z');
const identity: User = {
  id: 'user-1',
  clerkId: 'clerk_user_1',
  email: 'buyer@example.test',
  name: 'Sample Buyer',
  role: Role.USER,
  avatar: null,
  clerkUpdatedAt: now,
  deletedAt: null,
  createdAt: now,
  updatedAt: now,
};
const post = (body: string) =>
  POST(new Request('http://localhost/api/protected', { method: 'POST', body }));

beforeEach(() => vi.resetAllMocks());

describe('/api/protected', () => {
  it('GET returns 401 when unauthenticated and 200 when authenticated', async () => {
    getCurrentUser.mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);

    getCurrentUser.mockResolvedValueOnce(identity);
    getLiveProfile.mockResolvedValueOnce({
      name: 'Live Buyer',
      email: 'live@example.test',
      avatar: '',
      role: Role.USER,
    });
    const ok = await GET();
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({
      userId: identity.clerkId,
      user: { email: 'live@example.test' },
    });
  });

  it('POST enforces auth, rejects malformed JSON, validates with zod and strips extra fields', async () => {
    getCurrentUser.mockResolvedValueOnce(null);
    expect((await post('{"message":"hi"}')).status).toBe(401);

    getCurrentUser.mockResolvedValue(identity);
    expect((await post('{malformed')).status).toBe(400);
    expect((await post(JSON.stringify({ arbitrary: 'echo-me' }))).status).toBe(400);

    const valid = await post(JSON.stringify({ message: '  quack  ', extra: 'ignore-me' }));
    expect(valid.status).toBe(200);
    expect((await valid.json()).data).toEqual({ message: 'quack' });
  });
});
