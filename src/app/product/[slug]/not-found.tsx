import Link from 'next/link';

export default function ProductNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <h1 className="text-3xl font-bold text-gray-900">Product not found</h1>
      <p className="mt-2 text-gray-600">This product does not exist or is no longer available.</p>
      <Link href="/products" className="btn-primary mt-6 inline-block">
        Browse products
      </Link>
    </main>
  );
}
