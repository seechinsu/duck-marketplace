import Link from 'next/link';
import { buildProductsHref } from './Pagination';

export default function CategoryFilter({
  category,
  search,
  limit,
}: {
  category?: string;
  search?: string;
  limit?: number;
}) {
  if (!category) return null;
  return (
    <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
      <span>
        Category: <strong className="font-medium text-gray-900">{category}</strong>
      </span>
      <Link
        href={buildProductsHref(1, { search, limit })}
        className="text-primary-600 hover:underline"
      >
        Clear category
      </Link>
    </div>
  );
}
