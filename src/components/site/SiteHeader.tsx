import Link from 'next/link';
import { Search } from 'lucide-react';
import AuthStatus from '@/components/AuthStatus';

// Wraps instead of reordering, so tab order matches what is shown: on narrow screens the
// search, then the navigation, drop onto their own rows rather than scrolling sideways.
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
            className="max-w-2xl flex-[1_1_16rem] lg:mx-4"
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
