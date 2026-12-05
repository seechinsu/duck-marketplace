import Link from 'next/link';
import AuthStatus from '@/components/AuthStatus';

export function SiteHeader() {
  return (
    <header className="border-b bg-white shadow-xs">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="text-xl font-bold whitespace-nowrap text-primary-600 sm:text-2xl">
          <span aria-hidden="true">🦆</span> Duck Marketplace
        </Link>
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
