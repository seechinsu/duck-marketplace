// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ErrorPage from './error';
import NotFound from './not-found';
import HomePage from './page';

vi.mock('@clerk/nextjs', () => ({
  useAuth: () => ({ isSignedIn: false, isLoaded: true }),
  useUser: () => ({ user: null }),
  SignInButton: ({ children }: { children: ReactNode }) => <>{children}</>,
  SignUpButton: ({ children }: { children: ReactNode }) => <>{children}</>,
  UserButton: () => <div data-testid="user-button" />,
}));

afterEach(cleanup);

describe('App routes', () => {
  it('renders NotFound with heading and recovery links', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { level: 1, name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /browse products/i })).toHaveAttribute(
      'href',
      '/products',
    );
  });

  it('calls reset on ErrorPage retry', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const reset = vi.fn();
    render(<ErrorPage error={new Error('boom')} reset={reset} />);
    fireEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it('renders HomePage with valid heading order, labeled search, category links, and one feature section', () => {
    render(<HomePage />);
    const levels = screen.getAllByRole('heading').map((el) => Number(el.tagName.slice(1)));
    expect(levels[0]).toBe(1);
    expect(levels.every((lvl, i) => i === 0 || lvl - levels[i - 1] <= 1)).toBe(true);
    // The products route reads the term from `?search=` (as do its pagination links and
    // GET /api/products), so the header form must submit that exact field by GET.
    const searchbox = screen.getByRole('searchbox', { name: /search products/i });
    expect(searchbox).toHaveAttribute('name', 'search');
    const form = searchbox.closest('form');
    expect(form).toHaveAttribute('action', '/products');
    expect(form).toHaveAttribute('method', 'get');
    expect(screen.getByRole('link', { name: 'Electronics' })).toHaveAttribute(
      'href',
      '/products?category=electronics',
    );
    expect(screen.getAllByRole('heading', { name: /secure shopping/i })).toHaveLength(1);
  });
});
