import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createProductAction } from './actions';
import type { ProductDto } from './dto';
import type { CreateProductResult } from './mutations';

const { revalidatePath, createProduct } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  createProduct: vi.fn(),
}));

vi.mock('next/cache', () => ({ revalidatePath }));
vi.mock('./mutations', () => ({ createProduct }));

const product: ProductDto = {
  id: 'prod-1',
  name: 'Classic Rubber Duck',
  slug: 'classic.rubber.duck',
  description: 'A bath-ready yellow duck.',
  price: '19.99',
  images: ['https://images.unsplash.com/photo-1?w=400'],
  stock: 5,
  sku: 'DUCK-001',
  isActive: true,
  sellerId: 'seller-1',
  categoryId: 'cat-1',
  seller: { id: 'seller-1', name: 'Mallard Goods' },
  category: { name: 'Bath Toys', slug: 'bath-toys' },
  reviews: { average: 5, count: 1 },
  reviewList: [],
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-02T15:30:00.000Z',
};
const input = { name: 'Classic Rubber Duck', price: '19.99', sku: 'DUCK-001' };

beforeEach(() => vi.resetAllMocks());

describe('createProductAction', () => {
  it('passes the input through unchanged, returns the result and revalidates once', async () => {
    const result: CreateProductResult = { ok: true, data: product };
    createProduct.mockResolvedValue(result);

    await expect(createProductAction(input)).resolves.toBe(result);
    expect(createProduct).toHaveBeenCalledExactlyOnceWith(input);
    expect(createProduct.mock.calls[0]?.[0]).toBe(input);
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/products');
  });

  it('returns a failure result without revalidating', async () => {
    const result: CreateProductResult = {
      ok: false,
      error: { code: 'CONFLICT', message: 'SKU already exists', fieldErrors: { sku: ['Taken'] } },
    };
    createProduct.mockResolvedValue(result);

    await expect(createProductAction(input)).resolves.toBe(result);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('propagates a rejection without revalidating', async () => {
    const error = new Error('database unavailable');
    createProduct.mockRejectedValue(error);

    await expect(createProductAction(input)).rejects.toBe(error);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
