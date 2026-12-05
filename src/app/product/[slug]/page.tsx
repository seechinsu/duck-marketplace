import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import AuthStatus from '@/components/AuthStatus';
import { RatingStars } from '@/features/products/components/ProductCard';
import {
  formatDecimalPrice,
  formatRatingLabel,
  isAllowedProductImageUrl,
} from '@/features/products/dto';
import { getProductBySlug } from '@/features/products/queries';

const loadProduct = cache((slug: string) => getProductBySlug(slug));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await loadProduct((await params).slug);
  // Absolute so already-branded titles are not re-branded by the root '%s | Duck Marketplace' template.
  return p
    ? {
        title: { absolute: `${p.name} | Duck Marketplace` },
        description: p.description.slice(0, 160),
      }
    : {
        title: { absolute: 'Product Not Found | Duck Marketplace' },
        description: 'Product not found.',
      };
}

export default async function ProductDetailPage({ params }: Props) {
  const product = await loadProduct((await params).slug);
  if (!product) notFound();
  const { name, description, price, stock, seller, category, reviews, reviewList, images } =
    product;
  const img = images.find(isAllowedProductImageUrl);
  const categoryHref = `/products?category=${encodeURIComponent(category.slug)}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link href="/" className="text-2xl font-bold text-primary-600">
            🦆 Duck Marketplace
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/products" className="text-sm font-medium text-gray-700">
              Products
            </Link>
            <AuthStatus />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid grid-cols-1 gap-8 rounded-lg border bg-white p-6 lg:grid-cols-2">
          <div className="relative aspect-square overflow-hidden rounded-lg bg-gray-100">
            {img ? (
              <Image src={img} alt={name} fill priority sizes="50vw" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-gray-500">
                No image available
              </div>
            )}
          </div>
          <div className="flex flex-col gap-4">
            <Link
              href={categoryHref}
              className="w-fit rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700"
            >
              {category.name}
            </Link>
            <h1 className="text-3xl font-bold text-gray-900">{name}</h1>
            <RatingStars
              rating={reviews.average ?? 0}
              label={formatRatingLabel(reviews)}
              summary={reviews}
            />
            <div className="flex items-baseline gap-4">
              <span className="text-3xl font-bold text-primary-600">
                ${formatDecimalPrice(price)}
              </span>
              <span className={stock > 0 ? 'text-sm text-green-600' : 'text-sm text-red-600'}>
                {stock > 0 ? `${stock} in stock` : 'Out of stock'}
              </span>
            </div>
            <p className="text-sm text-gray-600">
              Sold by <strong className="text-gray-900">{seller.name ?? 'Unknown seller'}</strong>
            </p>
            <p className="whitespace-pre-line text-gray-700">{description}</p>
            <button
              type="button"
              disabled
              className="mt-4 w-full cursor-not-allowed rounded-lg border bg-gray-100 px-4 py-3 text-sm font-medium text-gray-500"
            >
              Add to Cart — Coming soon
            </button>
          </div>
        </div>
        <section aria-labelledby="reviews-heading" className="mt-8 rounded-lg border bg-white p-6">
          <h2 id="reviews-heading" className="text-xl font-bold text-gray-900">
            Customer Reviews ({reviews.count})
          </h2>
          {reviewList.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">No reviews yet for this product.</p>
          ) : (
            <ul className="mt-4 divide-y">
              {reviewList.map((r) => (
                <li key={r.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900">
                        {r.authorName ?? 'Anonymous'}
                      </span>
                      <RatingStars rating={r.rating} label={`Rated ${r.rating} out of 5`} />
                    </div>
                    <time dateTime={r.createdAt} className="text-xs text-gray-500">
                      {r.createdAt.slice(0, 10)}
                    </time>
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-gray-700">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
