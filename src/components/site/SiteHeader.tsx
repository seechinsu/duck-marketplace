import Link from 'next/link';
import { Search } from 'lucide-react';
import AuthStatus from '@/components/AuthStatus';

/**
 * Shared site header. Below `lg` the search form takes its own full-width row and the
 * navigation wraps under the wordmark when it does not fit, so narrow screens (320px)
 * never scroll horizontally. From `lg` up the search sits between them on one row; the
 * navigation drops to a second row only when the signed-in controls leave no room for it.
 */
export function SiteHeader({ showSearch = false }: { showSearch?: boolean }) {
  return (
    <header className="border-b bg-white shadow-xs">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="text-xl font-bold whitespace-nowrap text-primary-600 sm:text-2xl">
          <span aria-hidden="true">🦆</span> Duck Marketplace
        </Link>
        {showSearch ? (
          <form
            action="/products"
            method="get"
            role="search"
            className="order-last basis-full lg:order-none lg:mx-4 lg:max-w-2xl lg:flex-[1_1_16rem]"
          >
            <label htmlFor="site-search" className="sr-only">
              Search products
            </label>
            <div className="relative">
              <input
                id="site-search"
                name="search"
                type="search"
                placeholder="Search for products..."
                className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 focus:ring-2 focus:ring-primary-500 focus:outline-hidden"
              />
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 h-5 w-5 text-gray-400"
              />
            </div>
          </form>
        ) : null}
        <nav
          aria-label="Main"
          className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2"
        >
          <Link
            href="/products"
            className="px-3 py-2 text-sm font-medium whitespace-nowrap text-gray-700 hover:text-gray-900"
          >
            Buy &amp; Sell
          </Link>
          <AuthStatus />
        </nav>
      </div>
    </header>
  );
}
