import { Search as MagnifyingGlassIcon } from 'lucide-react';
import Link from 'next/link';
import AuthStatus from '@/components/AuthStatus';
import { listProducts } from '@/features/products/queries';
import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  listProductsQuerySchema,
  type ListProductsQuery,
} from '@/features/products/schemas';

type SearchParams = Record<string, string | string[] | undefined>;

function pickParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseSearchParams(params: SearchParams): ListProductsQuery {
  const raw = {
    page: pickParam(params.page),
    limit: pickParam(params.limit),
    search: pickParam(params.search),
    category: pickParam(params.category),
  };

  const parsed = listProductsQuerySchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }

  return {
    page: listProductsQuerySchema.shape.page.safeParse(raw.page).data ?? DEFAULT_PAGE,
    limit: listProductsQuerySchema.shape.limit.safeParse(raw.limit).data ?? DEFAULT_LIMIT,
    search: listProductsQuerySchema.shape.search.safeParse(raw.search).data,
    category: listProductsQuerySchema.shape.category.safeParse(raw.category).data,
  };
}

function buildProductsHref(
  pageNum: number,
  filters: { search?: string; category?: string; limit?: number },
): string {
  const searchParams = new URLSearchParams();
  if (pageNum > 1) searchParams.set('page', String(pageNum));
  if (filters.limit && filters.limit !== DEFAULT_LIMIT) {
    searchParams.set('limit', String(filters.limit));
  }
  if (filters.search) searchParams.set('search', filters.search);
  if (filters.category) searchParams.set('category', filters.category);
  const qs = searchParams.toString();
  return qs ? `/products?${qs}` : '/products';
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const query = parseSearchParams(await searchParams);
  const { items: products, pagination } = await listProducts(query);
  const { page, limit, total, totalPages } = pagination;
  const hasFilters = Boolean(query.search || query.category);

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

          {/* Search Form */}
          <form method="get" action="/products" className="flex max-w-md gap-2">
            <div className="relative flex-1">
              <label htmlFor="product-search" className="sr-only">
                Search products
              </label>
              <input
                id="product-search"
                name="search"
                type="search"
                placeholder="Search products..."
                maxLength={100}
                className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 focus:ring-2 focus:ring-primary-500 focus:outline-hidden"
                defaultValue={query.search ?? ''}
              />
              <MagnifyingGlassIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 left-3 h-5 w-5 text-gray-400"
              />
            </div>
            {query.category && <input type="hidden" name="category" value={query.category} />}
            <button type="submit" className="btn-primary shrink-0">
              Search
            </button>
          </form>

          {query.category && (
            <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
              <span>
                Category: <strong className="font-medium text-gray-900">{query.category}</strong>
              </span>
              <Link
                href={buildProductsHref(1, { search: query.search, limit })}
                className="text-primary-600 hover:underline"
              >
                Clear category
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Products Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {products.length === 0 ? (
          <div className="py-12 text-center">
            <h2 className="mb-2 text-lg font-medium text-gray-900">No products found</h2>
            <p className="text-gray-500">Try adjusting your search criteria.</p>
            {hasFilters && (
              <Link href="/products" className="btn-primary mt-4 inline-block">
                Reset filters
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mb-6">
              <p className="text-gray-600">
                Showing {products.length} of {total} products
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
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
                      <h2 className="mb-2 text-lg font-semibold text-gray-800 transition-colors hover:text-primary-600">
                        {product.name}
                      </h2>
                    </Link>

                    <p className="mb-3 line-clamp-2 text-sm text-gray-600">{product.description}</p>

                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center space-x-1">
                        {[...Array(5)].map((_, i) => (
                          <span
                            key={i}
                            aria-hidden="true"
                            className={`text-lg ${
                              i < Math.round(product.reviews.average ?? 0)
                                ? 'text-yellow-400'
                                : 'text-gray-300'
                            }`}
                          >
                            ★
                          </span>
                        ))}
                        <span className="ml-1 text-sm text-gray-500">
                          ({product.reviews.count})
                        </span>
                      </div>

                      <span className="text-sm text-gray-500">
                        by {product.seller.name ?? 'Unknown seller'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xl font-bold text-primary-600">${product.price}</span>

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
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <nav aria-label="Pagination" className="flex items-center space-x-2">
                  {page > 1 && (
                    <Link
                      href={buildProductsHref(page - 1, {
                        search: query.search,
                        category: query.category,
                        limit,
                      })}
                      className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50"
                    >
                      Previous
                    </Link>
                  )}

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <Link
                      key={pageNum}
                      href={buildProductsHref(pageNum, {
                        search: query.search,
                        category: query.category,
                        limit,
                      })}
                      aria-current={pageNum === page ? 'page' : undefined}
                      className={`rounded-md px-3 py-2 text-sm font-medium ${
                        pageNum === page
                          ? 'bg-primary-600 text-white'
                          : 'border border-gray-300 bg-white text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </Link>
                  ))}

                  {page < totalPages && (
                    <Link
                      href={buildProductsHref(page + 1, {
                        search: query.search,
                        category: query.category,
                        limit,
                      })}
                      className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50"
                    >
                      Next
                    </Link>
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
