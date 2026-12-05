import { Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  formatDecimalPrice,
  formatRatingLabel,
  isAllowedProductImageUrl,
  type ProductListItemDto,
  type ProductReviewSummaryDto,
} from '@/features/products/dto';

export function RatingStars({
  rating,
  label,
  summary,
}: {
  rating: number;
  label: string;
  summary?: ProductReviewSummaryDto;
}) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-1">
      <span className="sr-only">{label}</span>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star
          key={i}
          aria-hidden="true"
          fill="currentColor"
          className={`h-4 w-4 ${i < filled ? 'text-yellow-400' : 'text-gray-300'}`}
        />
      ))}
      {summary && (
        <span aria-hidden="true" className="ml-1 text-sm text-gray-500">
          {summary.average !== null ? `${summary.average.toFixed(1)} (${summary.count})` : '(0)'}
        </span>
      )}
    </div>
  );
}

export default function ProductCard({ product }: { product: ProductListItemDto }) {
  const { name, slug, description, price, stock, seller, reviews, images } = product;
  const img = images.find(isAllowedProductImageUrl);
  const href = `/product/${slug}`;

  return (
    <article className="card overflow-hidden transition-shadow hover:shadow-lg">
      <Link href={href} className="relative block aspect-square bg-gray-100">
        {img ? (
          <Image src={img} alt={name} fill sizes="25vw" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-500">
            No image available
          </div>
        )}
      </Link>
      <div className="p-4">
        <Link href={href}>
          <h2 className="mb-2 text-lg font-semibold text-gray-800 hover:text-primary-600">
            {name}
          </h2>
        </Link>
        <p className="mb-3 line-clamp-2 text-sm text-gray-600">{description}</p>
        <div className="mb-3 flex items-center justify-between gap-2">
          <RatingStars
            rating={reviews.average ?? 0}
            label={formatRatingLabel(reviews)}
            summary={reviews}
          />
          <span className="truncate text-sm text-gray-500">
            by {seller.name ?? 'Unknown seller'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xl font-bold text-primary-600">${formatDecimalPrice(price)}</span>
          <span className={stock > 0 ? 'text-sm text-green-600' : 'text-sm text-red-600'}>
            {stock > 0 ? `${stock} in stock` : 'Out of stock'}
          </span>
        </div>
      </div>
    </article>
  );
}
