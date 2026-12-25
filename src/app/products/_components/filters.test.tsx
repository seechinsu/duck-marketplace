// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_LIMIT, MAX_SEARCH_LENGTH } from '@/features/products/schemas';
import CategoryFilter from './CategoryFilter';
import EmptyState from './EmptyState';
import SearchForm from './SearchForm';

afterEach(() => cleanup());

const searchbox = () => screen.getByRole('searchbox', { name: 'Search products' });
const hiddenInputs = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLInputElement>('input[type="hidden"]'));

describe('SearchForm', () => {
  it('submits GET to /products with an accessible, prefilled search box', () => {
    const { container } = render(<SearchForm search="rubber duck" />);
    const form = container.querySelector('form');
    expect(form).toHaveAttribute('method', 'get');
    expect(form).toHaveAttribute('action', '/products');
    expect(searchbox()).toHaveValue('rubber duck');
    expect(searchbox()).toHaveAttribute('maxlength', String(MAX_SEARCH_LENGTH));
    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('type', 'submit');
  });

  it('carries category and a non-default limit as hidden inputs', () => {
    const { container } = render(
      <SearchForm search="duck" category="bath-toys" limit={DEFAULT_LIMIT * 2} />,
    );
    expect(hiddenInputs(container).map((i) => [i.name, i.value])).toEqual([
      ['category', 'bath-toys'],
      ['limit', String(DEFAULT_LIMIT * 2)],
    ]);
  });

  it('omits the hidden limit input at the default limit and hidden inputs without props', () => {
    const { container } = render(<SearchForm category="bath-toys" limit={DEFAULT_LIMIT} />);
    expect(hiddenInputs(container).map((i) => i.name)).toEqual(['category']);

    cleanup();
    const bare = render(<SearchForm />);
    expect(hiddenInputs(bare.container)).toHaveLength(0);
    expect(searchbox()).toHaveValue('');
  });
});

describe('CategoryFilter', () => {
  it('renders nothing without a category', () => {
    const { container } = render(<CategoryFilter search="duck" limit={24} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the category name and a clear link keeping search and non-default limit', () => {
    render(<CategoryFilter category="Bath Toys" search="rubber duck" limit={24} />);
    expect(screen.getByText('Bath Toys')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Clear category' })).toHaveAttribute(
      'href',
      '/products?limit=24&search=rubber+duck',
    );
  });
});

describe('EmptyState', () => {
  it('always shows the heading and only links a reset when filters are active', () => {
    const { container } = render(<EmptyState hasFilters={false} />);
    expect(screen.getByRole('heading', { name: 'No products found' })).toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();

    cleanup();
    render(<EmptyState hasFilters />);
    expect(screen.getByRole('heading', { name: 'No products found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Reset filters' })).toHaveAttribute(
      'href',
      '/products',
    );
  });
});
