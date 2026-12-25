import { describe, expect, it } from 'vitest';
import {
  createProductSchema,
  listProductsQuerySchema,
  MAX_IMAGES,
  MAX_LIMIT,
  MAX_SEARCH_LENGTH,
} from './schemas';

const validProduct = {
  name: 'Rubber Duck',
  description: 'A yellow bath duck.',
  price: '12.00',
  sku: 'DUCK-01',
  categoryId: 'cat-1',
};

describe('listProductsQuerySchema', () => {
  it('accepts MAX_LIMIT and rejects MAX_LIMIT + 1', () => {
    expect(listProductsQuerySchema.parse({ limit: MAX_LIMIT }).limit).toBe(MAX_LIMIT);
    expect(listProductsQuerySchema.safeParse({ limit: MAX_LIMIT + 1 }).success).toBe(false);
  });

  it('rejects page 0', () => {
    expect(listProductsQuerySchema.safeParse({ page: 0 }).success).toBe(false);
  });

  it('accepts search of MAX_SEARCH_LENGTH and rejects one character longer', () => {
    const maxSearch = 'a'.repeat(MAX_SEARCH_LENGTH);
    expect(listProductsQuerySchema.parse({ search: maxSearch }).search).toBe(maxSearch);
    expect(
      listProductsQuerySchema.safeParse({ search: 'a'.repeat(MAX_SEARCH_LENGTH + 1) }).success,
    ).toBe(false);
  });

  it('rejects a non-slug category with the expected message', () => {
    const result = listProductsQuerySchema.safeParse({ category: 'Not A Slug!' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Category must be a valid slug');
    }
  });
});

describe('createProductSchema', () => {
  it.each([
    ['largest decimal string', '99999999.99', '99999999.99'],
    ['largest decimal number', 99999999.99, '99999999.99'],
    ['leading zeros', '007.5', '7.50'],
  ])('accepts and normalizes price (%s)', (_, price, expected) => {
    expect(createProductSchema.parse({ ...validProduct, price }).price).toBe(expected);
  });

  it.each([
    ['100000000', 100000000],
    ['0', 0],
    ['0.00', '0.00'],
    ['-1', -1],
    ['1.999', 1.999],
  ])('rejects invalid price %s', (_, price) => {
    expect(createProductSchema.safeParse({ ...validProduct, price }).success).toBe(false);
  });

  it('accepts MAX_IMAGES https URLs and rejects one more', () => {
    const makeImages = (count: number) =>
      Array.from({ length: count }, (_, i) => `https://cdn.example.com/duck-${i}.jpg`);

    const accepted = createProductSchema.parse({
      ...validProduct,
      images: makeImages(MAX_IMAGES),
    });
    expect(accepted.images).toHaveLength(MAX_IMAGES);
    expect(
      createProductSchema.safeParse({ ...validProduct, images: makeImages(MAX_IMAGES + 1) })
        .success,
    ).toBe(false);
  });

  it('rejects an http:// image URL', () => {
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        images: ['http://cdn.example.com/duck.jpg'],
      }).success,
    ).toBe(false);
  });

  it('fails with an issue at path ["slug"] when name has no letters or digits', () => {
    const result = createProductSchema.safeParse({ ...validProduct, name: '---!!!---' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: ['slug'] })]),
      );
    }
  });
});
