import { auth, currentUser } from '@clerk/nextjs/server';
import Link from 'next/link';
import { CircleCheck, Package, Search as MagnifyingGlassIcon, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AuthStatus from '@/components/AuthStatus';

export default async function HomePage() {
  const { userId } = await auth();
  const user = await currentUser();

  return (
    <div className="min-h-screen bg-linear-to-br from-primary-50 to-primary-100">
      {/* Header */}
      <header className="border-b bg-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-primary-600">
                🦆 Duck Marketplace
              </Link>
            </div>

            {/* Search Bar */}
            <div className="mx-8 max-w-2xl flex-1">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search for products..."
                  className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 focus:ring-2 focus:ring-primary-500 focus:outline-hidden"
                />
                <MagnifyingGlassIcon className="absolute top-2.5 left-3 h-5 w-5 text-gray-400" />
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex items-center space-x-4">
              <Link
                href="/products"
                className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Buy & Sell
              </Link>
              <AuthStatus />
            </nav>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl md:text-6xl">
            Welcome to <span className="text-primary-600">Duck Marketplace</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base text-gray-500 sm:text-lg md:mt-5 md:max-w-3xl md:text-xl">
            Your trusted ecommerce marketplace for quality products. Browse, buy, and sell with
            confidence.
          </p>

          <div className="mx-auto mt-5 max-w-md sm:flex sm:justify-center md:mt-8">
            <div className="rounded-md shadow-sm">
              <Link
                href="/products"
                className="flex w-full items-center justify-center rounded-md border border-transparent bg-primary-600 px-8 py-3 text-base font-medium text-white hover:bg-primary-700 md:px-10 md:py-4 md:text-lg"
              >
                Browse Products
              </Link>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-20">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <div className="overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="shrink-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-500">
                      <Package className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Secure Shopping</h3>
                    <p className="text-sm text-gray-500">
                      Shop with confidence using our secure authentication system.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="shrink-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-green-500">
                      <CircleCheck className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Quality Products</h3>
                    <p className="text-sm text-gray-500">
                      Curated selection of high-quality products from trusted sellers.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="p-6">
                <div className="flex items-center">
                  <div className="shrink-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-purple-500">
                      <Zap className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-medium text-gray-900">Fast Delivery</h3>
                    <p className="text-sm text-gray-500">
                      Quick and reliable shipping to get your products to you fast.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Categories Section */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-12 text-center text-3xl font-bold">Shop by Category</h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { name: 'Electronics', icon: '💻', href: '/category/electronics' },
              { name: 'Clothing', icon: '👕', href: '/category/clothing' },
              { name: 'Home & Garden', icon: '🏡', href: '/category/home-garden' },
              { name: 'Books', icon: '📚', href: '/category/books' },
            ].map((category) => (
              <Link
                key={category.name}
                href={category.href}
                className="card p-6 text-center transition-shadow hover:shadow-lg"
              >
                <div className="mb-4 text-4xl">{category.icon}</div>
                <h3 className="text-lg font-semibold text-gray-800">{category.name}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-gray-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="mb-12 text-center text-3xl font-bold">Why Choose Duck?</h2>
          <div className="grid gap-8 md:grid-cols-3">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                <span className="text-2xl">🛡️</span>
              </div>
              <h3 className="mb-2 text-xl font-semibold">Secure Shopping</h3>
              <p className="text-gray-600">
                Your transactions are protected with industry-standard security.
              </p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                <span className="text-2xl">🚚</span>
              </div>
              <h3 className="mb-2 text-xl font-semibold">Fast Delivery</h3>
              <p className="text-gray-600">Quick and reliable shipping to your doorstep.</p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary-100">
                <span className="text-2xl">⭐</span>
              </div>
              <h3 className="mb-2 text-xl font-semibold">Quality Products</h3>
              <p className="text-gray-600">
                Curated selection of high-quality items from trusted sellers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div>
              <h3 className="mb-4 text-lg font-semibold">🦆 Duck Marketplace</h3>
              <p className="text-gray-300">
                Your trusted ecommerce marketplace for quality products.
              </p>
            </div>
            <div>
              <h4 className="text-md mb-4 font-semibold">Quick Links</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/products" className="text-gray-300 hover:text-white">
                    Products
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="text-gray-300 hover:text-white">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-gray-300 hover:text-white">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-md mb-4 font-semibold">Customer Service</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/help" className="text-gray-300 hover:text-white">
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link href="/shipping" className="text-gray-300 hover:text-white">
                    Shipping Info
                  </Link>
                </li>
                <li>
                  <Link href="/returns" className="text-gray-300 hover:text-white">
                    Returns
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-md mb-4 font-semibold">Connect</h4>
              <ul className="space-y-2">
                <li>
                  <Link href="/blog" className="text-gray-300 hover:text-white">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link href="/newsletter" className="text-gray-300 hover:text-white">
                    Newsletter
                  </Link>
                </li>
                <li>
                  <Link href="/social" className="text-gray-300 hover:text-white">
                    Social Media
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-gray-700 pt-8 text-center">
            <p className="text-gray-300">© 2024 Duck Marketplace. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
