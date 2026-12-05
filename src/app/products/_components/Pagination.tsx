import Link from 'next/link';
import { DEFAULT_LIMIT } from '@/features/products/schemas';

export type ProductFilterParams = { search?: string; category?: string; limit?: number };

export function buildProductsHref(pageNum: number, filters: ProductFilterParams): string {
  const qs = new URLSearchParams();
  if (pageNum > 1) qs.set('page', String(pageNum));
  if (filters.limit && filters.limit !== DEFAULT_LIMIT) qs.set('limit', String(filters.limit));
  if (filters.search) qs.set('search', filters.search);
  if (filters.category) qs.set('category', filters.category);
  const query = qs.toString();
  return query ? `/products?${query}` : '/products';
}

export default function Pagination({
  page,
  totalPages,
  search,
  category,
  limit,
}: ProductFilterParams & { page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  const filters = { search, category, limit };
  const btn =
    'rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-500 hover:bg-gray-50';
  return (
    <nav aria-label="Pagination" className="mt-8 flex justify-center gap-2">
      {page > 1 && (
        <Link href={buildProductsHref(page - 1, filters)} className={btn}>
          Previous
        </Link>
      )}
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
        <Link
          key={n}
          href={buildProductsHref(n, filters)}
          aria-current={n === page ? 'page' : undefined}
          className={n === page ? 'rounded-md bg-primary-600 px-3 py-2 text-sm text-white' : btn}
        >
          {n}
        </Link>
      ))}
      {page < totalPages && (
        <Link href={buildProductsHref(page + 1, filters)} className={btn}>
          Next
        </Link>
      )}
    </nav>
  );
}
