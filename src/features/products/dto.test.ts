import { describe, expect, it } from 'vitest';
import {
  formatDecimalPrice,
  formatRatingLabel,
  isAllowedProductImageUrl,
  summarizeReviews,
  toProductDto,
} from './dto';

describe('isAllowedProductImageUrl', () => {
  it.each([
    ['https unsplash URL', 'https://images.unsplash.com/photo-1?w=400', true],
    ['http unsplash URL', 'http://images.unsplash.com/photo-1', false],
    ['another host', 'https://example.com/duck.png', false],
    ['look-alike host', 'https://images.unsplash.com.evil.example/photo-1', false],
    ['malformed string', 'not a url', false],
    ['empty string', '', false],
    ['undefined', undefined, false],
  ])('returns %s -> %s', (_, url, expected) => {
    expect(isAllowedProductImageUrl(url)).toBe(expected);
  });
});

describe('formatDecimalPrice', () => {
  it.each([
    ['string without decimals', '20', '20.00'],
    ['string with one decimal', '19.5', '19.50'],
    ['string with surrounding spaces', ' 19.5 ', '19.50'],
    ['number', 25, '25.00'],
    ['object with toFixed', { toFixed: (dp?: number) => (19.9).toFixed(dp) }, '19.90'],
  ])('formats %s', (_, value, expected) => {
    expect(formatDecimalPrice(value)).toBe(expected);
  });
});

describe('summarizeReviews', () => {
  it('reports no average for an empty review list', () => {
    expect(summarizeReviews([])).toEqual({ average: null, count: 0 });
  });

  it('rounds the average to two decimals', () => {
    expect(summarizeReviews([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toEqual({
      average: 4.33,
      count: 3,
    });
  });
});

describe('formatRatingLabel', () => {
  it('handles no reviews, one review and several reviews', () => {
    expect(formatRatingLabel({ average: null, count: 0 })).toBe('No reviews yet');
    expect(formatRatingLabel({ average: 4.5, count: 1 })).toBe('Rated 4.5 out of 5 from 1 review');
    expect(formatRatingLabel({ average: 4.67, count: 3 })).toBe(
      'Rated 4.7 out of 5 from 3 reviews',
    );
  });
});

describe('toProductDto', () => {
  const detailRow = {
    id: 'prod-1',
    name: 'Classic Rubber Duck',
    slug: 'classic.rubber.duck',
    description: 'A bath-ready yellow duck.',
    price: '19.99',
    images: ['https://images.unsplash.com/photo-1?w=400'],
    stock: 5,
    sku: 'DUCK-001',
    seller: { id: 'seller-1', name: 'Mallard Goods' },
    category: { name: 'Bath Toys', slug: 'bath-toys' },
    isActive: true,
    sellerId: 'seller-1',
    categoryId: 'cat-1',
    createdAt: new Date('2026-12-01T12:00:00.000Z'),
    updatedAt: new Date('2026-12-02T15:30:00.000Z'),
    reviews: [
      {
        id: 'rev-1',
        rating: 5,
        comment: 'Quacks nicely.',
        createdAt: new Date('2026-12-03T09:00:00.000Z'),
        user: { id: 'user-1', name: 'Ada' },
      },
      { rating: 4 },
    ],
  };

  it('drops rating-only review rows from reviewList but counts them in the summary', () => {
    const dto = toProductDto(detailRow);

    expect(dto.reviews).toEqual({ average: 4.5, count: 2 });
    expect(dto.reviewList).toEqual([
      {
        id: 'rev-1',
        rating: 5,
        comment: 'Quacks nicely.',
        createdAt: '2026-12-03T09:00:00.000Z',
        authorName: 'Ada',
      },
    ]);
  });
});
