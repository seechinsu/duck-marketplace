export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid grid-cols-1 gap-8 rounded-lg border bg-white p-6 lg:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-lg bg-gray-200" />
        <div className="space-y-4">
          <div className="h-9 w-3/4 animate-pulse rounded bg-gray-200" />
          <div className="h-24 w-full animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
