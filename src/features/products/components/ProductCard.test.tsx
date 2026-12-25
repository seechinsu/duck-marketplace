// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ProductListItemDto } from '@/features/products/dto';
import ProductCard, { RatingStars } from './ProductCard';

const product: ProductListItemDto = {
  id: 'prod-1',
  name: 'Classic Rubber Duck',
  slug: 'classic-rubber-duck',
  description: 'Bath duck.',
  price: '19.5',
  images: ['https://images.unsplash.com/photo-1?w=400'],
  stock: 5,
  sku: 'DUCK-001',
  createdAt: '2026-12-01T12:00:00.000Z',
  seller: { id: 's1', name: 'Mallard Goods' },
  category: { name: 'Bath Toys', slug: 'bath-toys' },
  reviews: { average: 4.2, count: 12 },
};

const filledStars = (container: HTMLElement) =>
  container.querySelectorAll('svg.text-yellow-400').length;

afterEach(() => cleanup());

describe('RatingStars', () => {
  it.each([
    [4.4, 4],
    [4.5, 5],
    [0, 0],
  ])('renders five stars, %s rating fills %i', (rating, filled) => {
    const { container } = render(<RatingStars rating={rating} label="Rating" />);
    expect(container.querySelectorAll('svg')).toHaveLength(5);
    expect(filledStars(container)).toBe(filled);
  });

  it('renders the label as text', () => {
    render(<RatingStars rating={3} label="Rated 3.0 out of 5 from 1 review" />);
    expect(screen.getByText('Rated 3.0 out of 5 from 1 review')).toBeInTheDocument();
  });

  it('shows the summary as average and count', () => {
    render(<RatingStars rating={4} label="Rating" summary={{ average: 4.2, count: 12 }} />);
    expect(screen.getByText('4.2 (12)')).toBeInTheDocument();
  });

  it('shows (0) when the summary average is null', () => {
    render(<RatingStars rating={0} label="No reviews yet" summary={{ average: null, count: 0 }} />);
    expect(screen.getByText('(0)')).toBeInTheDocument();
  });

  it('shows no summary text without a summary', () => {
    render(<RatingStars rating={4} label="Rating" />);
    expect(screen.queryByText('4.2 (12)')).not.toBeInTheDocument();
    expect(screen.queryByText('(0)')).not.toBeInTheDocument();
  });
});

describe('ProductCard', () => {
  it('shows out of stock when stock is zero', () => {
    render(<ProductCard product={{ ...product, stock: 0 }} />);
    expect(screen.getByText('Out of stock')).toBeInTheDocument();
  });

  it('shows by Unknown seller when the seller name is null', () => {
    render(<ProductCard product={{ ...product, seller: { id: 's1', name: null } }} />);
    expect(screen.getByText('by Unknown seller')).toBeInTheDocument();
  });

  it('uses the first allowed image when an earlier host is not allowed', () => {
    render(
      <ProductCard
        product={{
          ...product,
          images: ['https://evil.example/a.jpg', 'https://images.unsplash.com/photo-2?w=400'],
        }}
      />,
    );
    expect(screen.getByRole('img', { name: 'Classic Rubber Duck' })).toHaveAttribute(
      'src',
      expect.stringContaining('images.unsplash.com'),
    );
  });
});
