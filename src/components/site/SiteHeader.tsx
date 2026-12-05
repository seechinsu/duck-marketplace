import Link from 'next/link';
import { Search } from 'lucide-react';
import AuthStatus from '@/components/AuthStatus';

export function SiteHeader({ showSearch = false }: { showSearch?: boolean }) {
  return (
    <header className="border-b bg-white shadow-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0 text-2xl font-bold text-primary-600">
          <span aria-hidden="true">🦆</span> Duck Marketplace
        </Link>
        {showSearch ? (
          <form action="/products" method="get" role="search" className="mx-4 max-w-2xl flex-1">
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
        <nav aria-label="Main" className="flex items-center space-x-4">
          <Link
            href="/products"
            className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            Buy &amp; Sell
          </Link>
          <AuthStatus />
        </nav>
      </div>
    </header>
  );
}
