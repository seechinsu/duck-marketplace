import { Suspense } from 'react';
import { auth, currentUser } from '@clerk/nextjs/server';
import { Search as MagnifyingGlassIcon } from 'lucide-react';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { Product, User, Review } from '@/generated/prisma/client';
import AuthStatus from '@/components/AuthStatus';

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const { userId } = await auth();
  const user = await currentUser();

  // Fetch products from the database
  const products = await prisma.product.findMany({
    where: { deletedAt: null },
    include: {
      seller: true,
      reviews: true,
    },
  });
  const total = products.length;
  const page = 1;
  const limit = 12;
  const totalPages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-primary-600">
                🦆 Duck Marketplace
              </Link>
            </div>

            <nav className="flex items-center space-x-4">
              <Link
                href="/"
                className="rounded-md px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Home
              </Link>
              <AuthStatus />
            </nav>
          </div>
        </div>
      </header>

      {/* Page Header */}
      <div className="border-b bg-white shadow-xs">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <h1 className="mb-4 text-3xl font-bold text-gray-900">Buy & Sell</h1>

          {/* Search Bar */}
          <div className="max-w-md">
            <div className="relative">
              <input
                type="text"
                placeholder="Search products..."
                className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 focus:ring-2 focus:ring-primary-500 focus:outline-hidden"
                defaultValue={params.search || ''}
              />
              <MagnifyingGlassIcon className="absolute top-2.5 left-3 h-5 w-5 text-gray-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {products.length === 0 ? (
          <div className="py-12 text-center">
            <h3 className="mb-2 text-lg font-medium text-gray-900">No products found</h3>
            <p className="text-gray-500">Try adjusting your search criteria.</p>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-gray-600">
                Showing {products.length} of {total} products
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              <Suspense fallback={<div>Loading products...</div>}>
                {products.map((product: Product & { seller: User; reviews: Review[] }) => (
                  <div
                    key={product.id}
                    className="card overflow-hidden transition-shadow hover:shadow-lg"
                  >
                    <Link href={`/product/${product.slug}`}>
                      <div className="relative aspect-square overflow-hidden bg-gray-200">
                        <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                          📦 Product Image
                        </div>
                      </div>
                    </Link>

                    <div className="p-4">
                      <Link href={`/product/${product.slug}`}>
                        <h3 className="mb-2 text-lg font-semibold text-gray-800 transition-colors hover:text-primary-600">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="mb-3 line-clamp-2 text-sm text-gray-600">
                        {product.description}
                      </p>

                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <span
                              key={i}
                              className={`text-lg ${
                                i < Math.round(product.reviews[0]?.rating || 0)
                                  ? 'text-yellow-400'
                                  : 'text-gray-300'
                              }`}
                            >
                              ★
                            </span>
                          ))}
                          <span className="ml-1 text-sm text-gray-500">
                            ({product.reviews.length})
                          </span>
                        </div>

                        <span className="text-sm text-gray-500">by {product.seller.name}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xl font-bold text-primary-600">
                          ${product.price.toFixed(2)}
                        </span>

                        <span
                          className={`text-sm ${
                            product.stock > 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                        </span>
                      </div>

                      <button
                        className="btn-primary mt-3 w-full disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={product.stock === 0}
                      >
                        {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                      </button>
                    </div>
                  </div>
                ))}
              </Suspense>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <nav className="flex items-center space-x-2">
                  {page > 1 && (
                    <a
                      href={`/products?page=${page - 1}${params.search ? `&search=${params.search}` : ''}${params.category ? `&category=${params.category}` : ''}`}
                      className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50"
                    >
                      Previous
                    </a>
                  )}

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <a
                      key={pageNum}
                      href={`/products?page=${pageNum}${params.search ? `&search=${params.search}` : ''}${params.category ? `&category=${params.category}` : ''}`}
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        pageNum === page
                          ? 'bg-primary-600 text-white'
                          : 'border border-gray-300 bg-white text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </a>
                  ))}

                  {page < totalPages && (
                    <a
                      href={`/products?page=${page + 1}${params.search ? `&search=${params.search}` : ''}${params.category ? `&category=${params.category}` : ''}`}
                      className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50"
                    >
                      Next
                    </a>
                  )}
                </nav>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
