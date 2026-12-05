import type { Metadata } from 'next';
import Link from 'next/link';
import AuthStatus from '@/components/AuthStatus';
import { listProducts } from '@/features/products/queries';
import {
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  listProductsQuerySchema,
  type ListProductsQuery,
} from '@/features/products/schemas';
import CategoryFilter from './_components/CategoryFilter';
import EmptyState from './_components/EmptyState';
import Pagination from './_components/Pagination';
import ProductGrid from './_components/ProductGrid';
import SearchForm from './_components/SearchForm';

export const metadata: Metadata = {
  // Absolute so the branded string survives the '%s | Duck Marketplace' root template (PR #57).
  title: { absolute: 'Products | Duck Marketplace' },
  description: 'Browse and search quality products on Duck Marketplace.',
};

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

      <main>
        <div className="border-b bg-white shadow-xs">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <h1 className="mb-4 text-3xl font-bold text-gray-900">Buy &amp; Sell</h1>
            <SearchForm search={query.search} category={query.category} limit={limit} />
            <CategoryFilter category={query.category} search={query.search} limit={limit} />
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {products.length === 0 ? (
            <EmptyState hasFilters={hasFilters} />
          ) : (
            <>
              <ProductGrid products={products} total={total} />
              <Pagination
                page={page}
                totalPages={totalPages}
                search={query.search}
                category={query.category}
                limit={limit}
              />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
