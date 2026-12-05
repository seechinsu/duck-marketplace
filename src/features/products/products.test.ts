import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma, Role, type User } from '@/generated/prisma/client';
import {
  formatRatingLabel,
  isAllowedProductImageUrl,
  summarizeReviews,
  toProductDto,
  toProductListItemDto,
} from './dto';
import { createProduct } from './mutations';
import { getProductBySlug, listProducts, productDetailSelect, productListSelect } from './queries';
import { createProductSchema, listProductsQuerySchema } from './schemas';

const { findFirst, findMany, count, create, getCurrentUser, hasRole } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  getCurrentUser: vi.fn(),
  hasRole: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ prisma: { product: { findFirst, findMany, count, create } } }));
vi.mock('@/lib/auth/identity', () => ({ getCurrentUser, hasRole }));

const createdAt = new Date('2026-12-01T12:00:00.000Z');
const updatedAt = new Date('2026-12-02T15:30:00.000Z');
const sellerUser: User = {
  id: 'seller-1',
  clerkId: 'user_seller_1',
  email: 'seller@example.test',
  name: 'Mallard Goods',
  role: Role.SELLER,
  avatar: null,
  clerkUpdatedAt: createdAt,
  deletedAt: null,
  createdAt,
  updatedAt,
};
const baseInput = {
  name: 'Classic Rubber Duck',
  description: 'A bath-ready yellow duck.',
  price: '19.99',
  stock: 5,
  sku: 'DUCK-001',
  categoryId: 'cat-1',
  images: ['https://images.unsplash.com/photo-1?w=400'],
};

beforeEach(() => vi.resetAllMocks());

describe('listProductsQuerySchema', () => {
  it('applies defaults and trims valid filters', () => {
    expect(listProductsQuerySchema.parse({})).toEqual({
      page: 1,
      limit: 12,
      search: undefined,
      category: undefined,
    });
    expect(
      listProductsQuerySchema.parse({
        page: '2',
        limit: '48',
        search: '  duck  ',
        category: ' home-garden ',
      }),
    ).toEqual({ page: 2, limit: 48, search: 'duck', category: 'home-garden' });
    expect(listProductsQuerySchema.parse({ search: '   ', category: '' })).toEqual({
      page: 1,
      limit: 12,
      search: undefined,
      category: undefined,
    });
  });

  it.each([
    ['page "12oops"', { page: '12oops' }],
    ['NaN page', { page: Number.NaN }],
    ['"NaN" page', { page: 'NaN' }],
    ['zero page', { page: 0 }],
    ['negative page', { page: -1 }],
    ['decimal page', { page: '1.5' }],
    ['limit "12oops"', { limit: '12oops' }],
    ['zero limit', { limit: 0 }],
    ['negative limit', { limit: '-5' }],
    ['huge limit', { limit: 49 }],
    ['huge string limit', { limit: '1000' }],
    ['search > 100 chars', { search: 'a'.repeat(101) }],
    ['invalid category slug', { category: '../secret' }],
  ])('rejects %s', (_, input) => {
    expect(listProductsQuerySchema.safeParse(input).success).toBe(false);
  });
});

describe('createProductSchema', () => {
  it('normalizes decimal prices, generates slug via slugify, and applies defaults', () => {
    const fromString = createProductSchema.parse({ ...baseInput, price: '10.5' });
    expect(fromString).toMatchObject({ price: '10.50', slug: 'classic.rubber.duck' });

    const minimal = createProductSchema.parse({
      name: 'Minimal Duck',
      description: 'Simple.',
      price: 25,
      sku: 'DUCK-002',
      categoryId: 'cat-1',
      slug: 'custom-slug',
    });
    expect(minimal).toMatchObject({ price: '25.00', slug: 'custom-slug', stock: 0, images: [] });
  });

  it.each([
    ['price "12oops"', { price: '12oops' }],
    ['negative price', { price: -5 }],
    ['negative string price', { price: '-0.01' }],
    ['zero price', { price: 0 }],
    ['zero string price', { price: '0.00' }],
    ['NaN price', { price: Number.NaN }],
    ['Infinity price', { price: Number.POSITIVE_INFINITY }],
    ['>2 decimals', { price: '12.345' }],
    ['negative stock', { stock: -1 }],
    ['float stock', { stock: 2.5 }],
    ['string stock "12oops"', { stock: '12oops' }],
    ['http image URL', { images: ['http://example.com/duck.png'] }],
    ['>10 images', { images: Array.from({ length: 11 }, (_, i) => `https://a.test/${i}`) }],
    ['unsluggable name', { name: '!!!' }],
  ])('rejects %s', (_, override) => {
    expect(createProductSchema.safeParse({ ...baseInput, ...override }).success).toBe(false);
  });
});

describe('DTO serialization and DAL', () => {
  it('serializes Decimal price, ISO dates, narrow relations and review summary', () => {
    const row = {
      id: 'prod-1',
      ...baseInput,
      slug: 'classic.rubber.duck',
      price: new Prisma.Decimal('19.5'),
      isActive: true,
      sellerId: 'seller-1',
      createdAt,
      updatedAt,
      seller: { id: 'seller-1', name: 'Mallard Goods' },
      category: { name: 'Bath Toys', slug: 'bath-toys' },
      reviews: [{ rating: 5 }, { rating: 5 }, { rating: 4 }],
    };

    expect(toProductListItemDto(row)).toMatchObject({
      price: '19.50',
      createdAt: '2026-12-01T12:00:00.000Z',
      seller: { id: 'seller-1', name: 'Mallard Goods' },
      category: { name: 'Bath Toys', slug: 'bath-toys' },
      reviews: { average: 4.67, count: 3 },
    });
    expect(toProductDto(row).updatedAt).toBe('2026-12-02T15:30:00.000Z');
    expect(summarizeReviews([])).toEqual({ average: null, count: 0 });
  });

  it('lists only active non-deleted products with narrow select and pagination', async () => {
    findMany.mockResolvedValue([]);
    count.mockResolvedValue(25);

    const result = await listProducts({
      page: 2,
      limit: 10,
      search: 'duck',
      category: 'bath-toys',
    });
    expect(findMany).toHaveBeenCalledWith({
      where: {
        isActive: true,
        deletedAt: null,
        category: { slug: 'bath-toys' },
        OR: [
          { name: { contains: 'duck', mode: 'insensitive' } },
          { description: { contains: 'duck', mode: 'insensitive' } },
        ],
      },
      select: productListSelect,
      skip: 10,
      take: 10,
      orderBy: { createdAt: 'desc' },
    });
    expect(Object.keys(productListSelect.seller.select)).toEqual(['id', 'name']);
    expect(result.pagination).toEqual({ page: 2, limit: 10, total: 25, totalPages: 3 });
  });

  it('derives sellerId from getCurrentUser() and ignores caller sellerId', async () => {
    getCurrentUser.mockResolvedValue(sellerUser);
    hasRole.mockResolvedValue(true);
    create.mockResolvedValue({
      id: 'prod-1',
      ...baseInput,
      slug: 'classic.rubber.duck',
      price: new Prisma.Decimal('19.99'),
      isActive: true,
      sellerId: sellerUser.id,
      createdAt,
      updatedAt,
      seller: { id: sellerUser.id, name: sellerUser.name },
      category: { name: 'Bath Toys', slug: 'bath-toys' },
      reviews: [],
    });

    const result = await createProduct({ ...baseInput, sellerId: 'attacker-id' });
    expect(result.ok).toBe(true);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ sellerId: 'seller-1' }) }),
    );
  });

  it('gets active non-deleted product by slug and returns null for inactive/deleted/blank', async () => {
    findFirst.mockResolvedValueOnce({
      id: 'prod-1',
      ...baseInput,
      slug: 'classic.rubber.duck',
      price: new Prisma.Decimal('19.99'),
      isActive: true,
      sellerId: 'seller-1',
      createdAt,
      updatedAt,
      seller: { id: 'seller-1', name: 'Mallard Goods' },
      category: { name: 'Bath Toys', slug: 'bath-toys' },
      reviews: [
        { id: 'rev-1', rating: 5, comment: 'Great!', createdAt, user: { id: 'u1', name: 'Quack' } },
      ],
    });
    const product = await getProductBySlug('classic.rubber.duck');
    expect(findFirst).toHaveBeenCalledWith({
      where: { slug: 'classic.rubber.duck', isActive: true, deletedAt: null },
      select: productDetailSelect,
    });
    expect(Object.keys(productDetailSelect.reviews.select.user.select)).toEqual(['id', 'name']);
    expect(product?.reviewList).toEqual([
      {
        id: 'rev-1',
        rating: 5,
        comment: 'Great!',
        createdAt: createdAt.toISOString(),
        authorName: 'Quack',
      },
    ]);

    findFirst.mockResolvedValueOnce(null);
    expect(await getProductBySlug('deleted-duck')).toBeNull();
    findFirst.mockResolvedValueOnce({ isActive: false });
    expect(await getProductBySlug('inactive-duck')).toBeNull();
    findFirst.mockClear();
    expect(await getProductBySlug('  ')).toBeNull();
    expect(findFirst).not.toHaveBeenCalled();

    expect(isAllowedProductImageUrl('https://images.unsplash.com/photo-1')).toBe(true);
    expect(isAllowedProductImageUrl('https://evil.example/a.png')).toBe(false);
    expect(formatRatingLabel({ average: 4.2, count: 12 })).toBe(
      'Rated 4.2 out of 5 from 12 reviews',
    );
    expect(formatRatingLabel({ average: null, count: 0 })).toBe('No reviews yet');
  });
});
