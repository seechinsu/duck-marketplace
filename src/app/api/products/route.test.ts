import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma, Role, type User } from '@/generated/prisma/client';
import { GET, POST } from './route';

const { findMany, count, create, getCurrentUser, hasRole } = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  getCurrentUser: vi.fn(),
  hasRole: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ prisma: { product: { findMany, count, create } } }));
vi.mock('@/lib/auth/identity', () => ({ getCurrentUser, hasRole }));

const now = new Date('2026-12-01T10:00:00.000Z');
const seller: User = {
  id: 'seller-1',
  clerkId: 'user_seller_1',
  email: 'seller@example.test',
  name: 'Sample Seller',
  role: Role.SELLER,
  avatar: null,
  clerkUpdatedAt: now,
  deletedAt: null,
  createdAt: now,
  updatedAt: now,
};
const validPayload = {
  name: 'Golden Duck',
  description: 'Collector edition duck.',
  price: '49.95',
  stock: 3,
  sku: 'GOLD-001',
  categoryId: 'cat-1',
  images: ['https://images.unsplash.com/photo-1?w=400'],
};
const createdRow = {
  id: 'prod-1',
  ...validPayload,
  slug: 'golden.duck',
  price: new Prisma.Decimal('49.95'),
  isActive: true,
  sellerId: seller.id,
  createdAt: now,
  updatedAt: now,
  seller: { id: seller.id, name: seller.name },
  category: { name: 'Collectibles', slug: 'collectibles' },
  reviews: [],
};

const postJson = (body: string) =>
  POST(
    new NextRequest('http://localhost/api/products', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    }),
  );

beforeEach(() => vi.resetAllMocks());

describe('GET /api/products', () => {
  it.each(['?page=NaN', '?page=12oops', '?page=0', '?limit=999', '?limit=-1'])(
    'returns 400 with fieldErrors for %s',
    async (qs) => {
      const response = await GET(new NextRequest(`http://localhost/api/products${qs}`));
      expect(response.status).toBe(400);
      expect((await response.json()).fieldErrors).toBeDefined();
      expect(findMany).not.toHaveBeenCalled();
    },
  );

  it('returns 200 with DTO list and pagination', async () => {
    findMany.mockResolvedValue([createdRow]);
    count.mockResolvedValue(1);
    const response = await GET(
      new NextRequest('http://localhost/api/products?page=1&limit=12&category=collectibles'),
    );
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.items[0]).toMatchObject({
      price: '49.95',
      createdAt: '2026-12-01T10:00:00.000Z',
      reviews: { average: null, count: 0 },
    });
    expect(body.pagination).toEqual({ page: 1, limit: 12, total: 1, totalPages: 1 });
  });
});

describe('POST /api/products', () => {
  it('returns 401 when unauthenticated', async () => {
    getCurrentUser.mockResolvedValue(null);
    expect((await postJson(JSON.stringify(validPayload))).status).toBe(401);
    expect(hasRole).not.toHaveBeenCalled();
  });

  it('returns 403 when lacking SELLER or ADMIN role', async () => {
    getCurrentUser.mockResolvedValue(seller);
    hasRole.mockResolvedValue(false);
    expect((await postJson(JSON.stringify(validPayload))).status).toBe(403);
    expect(hasRole).toHaveBeenCalledExactlyOnceWith(Role.SELLER, Role.ADMIN);
  });

  it('returns 400 on malformed JSON and invalid fields', async () => {
    getCurrentUser.mockResolvedValue(seller);
    hasRole.mockResolvedValue(true);
    expect((await postJson('{bad json')).status).toBe(400);

    const invalid = await postJson(JSON.stringify({ ...validPayload, price: '12oops', stock: -2 }));
    const body = await invalid.json();
    expect(invalid.status).toBe(400);
    expect(body.fieldErrors).toMatchObject({ price: expect.any(Array), stock: expect.any(Array) });
  });

  it.each(['sku', 'slug'] as const)('returns 409 on duplicate %s (P2002)', async (field) => {
    getCurrentUser.mockResolvedValue(seller);
    hasRole.mockResolvedValue(true);
    create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
        meta: { target: [field] },
      }),
    );
    const response = await postJson(JSON.stringify(validPayload));
    expect(response.status).toBe(409);
    expect((await response.json()).fieldErrors?.[field]).toBeDefined();
  });

  it('returns 201 with serialized ProductDto', async () => {
    getCurrentUser.mockResolvedValue(seller);
    hasRole.mockResolvedValue(true);
    create.mockResolvedValue(createdRow);
    const response = await postJson(JSON.stringify(validPayload));
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      id: 'prod-1',
      price: '49.95',
      slug: 'golden.duck',
      sellerId: seller.id,
      createdAt: '2026-12-01T10:00:00.000Z',
    });
  });
});
