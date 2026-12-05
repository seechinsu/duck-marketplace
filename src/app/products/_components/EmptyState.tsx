import Link from 'next/link';

export default function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="py-12 text-center">
      <h2 className="mb-2 text-lg font-medium text-gray-900">No products found</h2>
      <p className="text-gray-500">Try adjusting your search criteria.</p>
      {hasFilters && (
        <Link href="/products" className="btn-primary mt-4 inline-block">
          Reset filters
        </Link>
      )}
    </div>
  );
}
