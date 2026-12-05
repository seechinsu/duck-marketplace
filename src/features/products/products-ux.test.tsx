// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProductDetailPage, { generateMetadata } from '@/app/product/[slug]/page';
import Pagination from '@/app/products/_components/Pagination';
import ProductsPage from '@/app/products/page';
import { Prisma } from '@/generated/prisma/client';
import ProductCard from './components/ProductCard';
import type { ProductListItemDto } from './dto';

const { findFirst, findMany, count, notFound } = vi.hoisted(() => ({
  findFirst: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));
vi.mock('@/lib/db', () => ({ prisma: { product: { findFirst, findMany, count } } }));
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('@clerk/nextjs', () => ({
  useAuth: () => ({ isSignedIn: false, isLoaded: true }),
  useUser: () => ({ user: null }),
  SignInButton: ({ children }: { children: ReactNode }) => <>{children}</>,
  SignUpButton: ({ children }: { children: ReactNode }) => <>{children}</>,
  UserButton: () => <div data-testid="user-button" />,
}));

const now = new Date('2026-12-01T12:00:00.000Z');
const cardProduct: ProductListItemDto = {
  id: 'prod-1',
  name: 'Classic Rubber Duck',
  slug: 'classic-rubber-duck',
  description: 'Bath duck.',
  price: '19.5',
  images: ['https://images.unsplash.com/photo-1?w=400'],
  stock: 5,
  sku: 'DUCK-001',
  createdAt: now.toISOString(),
  seller: { id: 's1', name: 'Mallard Goods' },
  category: { name: 'Bath Toys', slug: 'bath-toys' },
  reviews: { average: 4.2, count: 12 },
};
const detailRow = {
  ...cardProduct,
  price: new Prisma.Decimal('49.95'),
  isActive: true,
  sellerId: 's1',
  categoryId: 'c1',
  createdAt: now,
  updatedAt: now,
  reviews: [
    {
      id: 'r1',
      rating: 5,
      comment: 'Shiny duck.',
      createdAt: now,
      user: { id: 'u1', name: 'Alex' },
    },
  ],
};
const link = (name: string) => screen.getByRole('link', { name });
const slugParams = (slug: string) => ({ params: Promise.resolve({ slug }) });

function expectSharedChrome() {
  const [banner] = screen.getAllByRole('banner');
  const [main] = screen.getAllByRole('main');
  const [footer] = screen.getAllByRole('contentinfo');
  expect(screen.getAllByRole('banner')).toHaveLength(1);
  expect(screen.getAllByRole('main')).toHaveLength(1);
  expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
  expect(main).not.toContainElement(banner);
  expect(main).not.toContainElement(footer);
  const nav = within(banner).getByRole('navigation', { name: 'Main' });
  expect(within(nav).getByRole('link', { name: 'Buy & Sell' })).toHaveAttribute(
    'href',
    '/products',
  );
  expect(within(nav).getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
  expect(within(footer).getByRole('link', { name: 'About Us' })).toHaveAttribute('href', '/about');
  expect(within(footer).getByRole('link', { name: 'Returns' })).toHaveAttribute('href', '/returns');
}

beforeEach(() => vi.resetAllMocks());
afterEach(() => cleanup());

describe('ProductCard', () => {
  it('renders accessible rating, hidden stars, formatted price, image, and links', () => {
    const { container } = render(<ProductCard product={cardProduct} />);
    expect(screen.getByText('Rated 4.2 out of 5 from 12 reviews')).toBeInTheDocument();
    container
      .querySelectorAll('svg')
      .forEach((s) => expect(s).toHaveAttribute('aria-hidden', 'true'));
    expect(screen.getByText('$19.50')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Classic Rubber Duck' })).toBeInTheDocument();
    screen
      .getAllByRole('link')
      .forEach((l) => expect(l).toHaveAttribute('href', '/product/classic-rubber-duck'));
    expect(screen.queryByRole('button', { name: /add to cart/i })).not.toBeInTheDocument();
  });

  it('uses placeholder for disallowed image host and zero reviews', () => {
    render(
      <ProductCard
        product={{
          ...cardProduct,
          images: ['https://evil.example/a.jpg'],
          reviews: { average: null, count: 0 },
        }}
      />,
    );
    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
    expect(screen.getByText('No image available')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('Pagination', () => {
  it('preserves search, category, and limit in hrefs and hides single page', () => {
    render(
      <Pagination page={2} totalPages={3} search="rubber duck" category="bath-toys" limit={24} />,
    );
    const qs = 'limit=24&search=rubber+duck&category=bath-toys';
    expect(link('Previous')).toHaveAttribute('href', `/products?${qs}`);
    expect(link('1')).toHaveAttribute('href', `/products?${qs}`);
    expect(link('2')).toHaveAttribute('aria-current', 'page');
    expect(link('Next')).toHaveAttribute('href', `/products?page=3&${qs}`);
    cleanup();
    expect(render(<Pagination page={1} totalPages={1} />).container).toBeEmptyDOMElement();
  });
});

describe('ProductsPage', () => {
  it('renders shared site chrome with search, category filter, items, and pagination', async () => {
    findMany.mockResolvedValueOnce([detailRow]);
    count.mockResolvedValueOnce(25);
    render(
      await ProductsPage({
        searchParams: Promise.resolve({ search: 'duck', category: 'bath-toys' }),
      }),
    );
    expectSharedChrome();
    expect(screen.getByRole('heading', { level: 1, name: 'Buy & Sell' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('duck');
    expect(link('Clear category')).toHaveAttribute('href', '/products?search=duck');
    expect(link('Next')).toHaveAttribute('href', '/products?page=2&search=duck&category=bath-toys');
    const productLinks = screen.getAllByRole('link', { name: 'Classic Rubber Duck' });
    expect(productLinks).toHaveLength(2);
    productLinks.forEach((l) => expect(l).toHaveAttribute('href', '/product/classic-rubber-duck'));
  });
});

describe('ProductDetailPage', () => {
  it('calls notFound when the product is missing', async () => {
    findFirst.mockResolvedValue(null);
    await expect(ProductDetailPage(slugParams('missing'))).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalledOnce();
  });

  it('renders shared site chrome, details, category link, review list, image/placeholder, and metadata', async () => {
    findFirst.mockResolvedValueOnce(detailRow);
    render(await ProductDetailPage(slugParams('classic-rubber-duck')));
    expectSharedChrome();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Classic Rubber Duck' }),
    ).toBeInTheDocument();
    expect(screen.getByText('$49.95')).toBeInTheDocument();
    expect(screen.getByText('5 in stock')).toBeInTheDocument();
    expect(screen.getByText('Mallard Goods')).toBeInTheDocument();
    expect(screen.getByText('Rated 5.0 out of 5 from 1 review')).toBeInTheDocument();
    expect(screen.getByText('Shiny duck.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Classic Rubber Duck' })).toBeInTheDocument();
    expect(link('Bath Toys')).toHaveAttribute('href', '/products?category=bath-toys');
    expect(screen.getByRole('button', { name: /coming soon/i })).toBeDisabled();

    cleanup();
    findFirst.mockResolvedValueOnce({ ...detailRow, images: ['https://evil.example/a.png'] });
    render(await ProductDetailPage(slugParams('classic-rubber-duck')));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('No image available')).toBeInTheDocument();

    findFirst.mockResolvedValueOnce(detailRow);
    expect(await generateMetadata(slugParams('classic-rubber-duck'))).toEqual({
      title: { absolute: 'Classic Rubber Duck | Duck Marketplace' },
      description: 'Bath duck.',
    });
  });
});
