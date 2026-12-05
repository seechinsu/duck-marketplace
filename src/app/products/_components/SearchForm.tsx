import { Search } from 'lucide-react';
import { DEFAULT_LIMIT, MAX_SEARCH_LENGTH } from '@/features/products/schemas';

export default function SearchForm({
  search,
  category,
  limit,
}: {
  search?: string;
  category?: string;
  limit?: number;
}) {
  return (
    <form method="get" action="/products" role="search" className="flex max-w-md gap-2">
      <div className="relative flex-1">
        <label htmlFor="product-search" className="sr-only">
          Search products
        </label>
        <input
          id="product-search"
          name="search"
          type="search"
          placeholder="Search products..."
          maxLength={MAX_SEARCH_LENGTH}
          defaultValue={search ?? ''}
          className="w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10"
        />
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 left-3 h-5 w-5 text-gray-400"
        />
      </div>
      {category && <input type="hidden" name="category" value={category} />}
      {limit && limit !== DEFAULT_LIMIT && (
        <input type="hidden" name="limit" value={String(limit)} />
      )}
      <button type="submit" className="btn-primary shrink-0">
        Search
      </button>
    </form>
  );
}
