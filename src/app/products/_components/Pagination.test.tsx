// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import Pagination, {
  type ProductFilterParams,
  buildProductsHref,
} from '@/app/products/_components/Pagination';
import { DEFAULT_LIMIT } from '@/features/products/schemas';

afterEach(() => cleanup());

const link = (name: string) => screen.getByRole('link', { name });

describe('buildProductsHref', () => {
  const cases: { name: string; page: number; filters: ProductFilterParams; href: string }[] = [
    { name: 'page 1 with no filters', page: 1, filters: {}, href: '/products' },
    {
      name: 'page 1 leaves out page',
      page: 1,
      filters: { search: 'duck' },
      href: '/products?search=duck',
    },
    { name: 'page 2', page: 2, filters: {}, href: '/products?page=2' },
    {
      name: 'limit equal to DEFAULT_LIMIT',
      page: 1,
      filters: { limit: DEFAULT_LIMIT },
      href: '/products',
    },
    { name: 'non-default limit', page: 1, filters: { limit: 24 }, href: '/products?limit=24' },
    {
      name: 'empty search and category',
      page: 1,
      filters: { search: '', category: '' },
      href: '/products',
    },
    {
      name: 'search with spaces and &',
      page: 1,
      filters: { search: 'rubber duck & cat' },
      href: '/products?search=rubber+duck+%26+cat',
    },
  ];

  it.each(cases)('$name', ({ page, filters, href }) => {
    expect(buildProductsHref(page, filters)).toBe(href);
  });
});

describe('Pagination', () => {
  it('on the first page hides Previous and links Next', () => {
    render(<Pagination page={1} totalPages={3} />);
    expect(screen.queryByRole('link', { name: 'Previous' })).not.toBeInTheDocument();
    expect(link('Next')).toHaveAttribute('href', '/products?page=2');
  });

  it('on the last page hides Next and links Previous', () => {
    render(<Pagination page={3} totalPages={3} />);
    expect(link('Previous')).toHaveAttribute('href', '/products?page=2');
    expect(screen.queryByRole('link', { name: 'Next' })).not.toBeInTheDocument();
  });

  it('marks only the current page with aria-current="page"', () => {
    render(<Pagination page={2} totalPages={4} search="duck" />);
    const current = screen.getAllByRole('link').filter((l) => l.getAttribute('aria-current'));
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent('2');
    expect(current[0]).toHaveAttribute('aria-current', 'page');
    expect(current[0]).toHaveAttribute('href', '/products?page=2&search=duck');
  });
});
