import Image from 'next/image';
import Link from 'next/link';
import { Star as StarIcon } from 'lucide-react';

interface ProductCardProps {
  product: {
    id: string;
    name: string;
    description: string;
    price: number;
    images: string[];
    slug: string;
    stock: number;
    reviews: { rating: number }[];
    seller: {
      id: string;
      name: string;
    };
  };
}

export default function ProductCard({ product }: ProductCardProps) {
  const averageRating =
    product.reviews.length > 0
      ? product.reviews.reduce((acc, review) => acc + review.rating, 0) / product.reviews.length
      : 0;

  return (
    <div className="card overflow-hidden transition-shadow hover:shadow-lg">
      <Link href={`/product/${product.slug}`}>
        <div className="relative aspect-square overflow-hidden">
          <Image
            src={product.images[0] || '/placeholder-product.jpg'}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-300 hover:scale-105"
          />
        </div>
      </Link>

      <div className="p-4">
        <Link href={`/product/${product.slug}`}>
          <h3 className="mb-2 text-lg font-semibold text-gray-800 transition-colors hover:text-primary-600">
            {product.name}
          </h3>
        </Link>

        <p className="mb-3 line-clamp-2 text-sm text-gray-600">{product.description}</p>

        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center space-x-1">
            {[...Array(5)].map((_, i) => (
              <StarIcon
                key={i}
                fill="currentColor"
                className={`h-4 w-4 ${
                  i < Math.round(averageRating) ? 'text-yellow-400' : 'text-gray-300'
                }`}
              />
            ))}
            <span className="ml-1 text-sm text-gray-500">({product.reviews.length})</span>
          </div>

          <span className="text-sm text-gray-500">by {product.seller.name}</span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xl font-bold text-primary-600">${product.price.toFixed(2)}</span>

          <span className={`text-sm ${product.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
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
  );
}
