export interface ProductSellerDto {
  id: string;
  name: string | null;
}

export interface ProductCategoryDto {
  name: string;
  slug: string;
}

export interface ProductReviewSummaryDto {
  average: number | null;
  count: number;
}

export interface ProductReviewDto {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  authorName: string | null;
}

export interface ProductListItemDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: string;
  images: string[];
  stock: number;
  sku: string;
  createdAt: string;
  seller: ProductSellerDto;
  category: ProductCategoryDto;
  reviews: ProductReviewSummaryDto;
}

export interface ProductDto extends ProductListItemDto {
  isActive: boolean;
  updatedAt: string;
  sellerId: string;
  categoryId: string;
  reviewList: ProductReviewDto[];
}

export interface PaginationDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedProductsDto {
  items: ProductListItemDto[];
  pagination: PaginationDto;
}

type DecimalLike = { toFixed(dp?: number): string } | string | number;
type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
  user: { id: string; name: string | null };
};
type ProductListRow = Omit<ProductListItemDto, 'price' | 'createdAt' | 'reviews'> & {
  price: DecimalLike;
  createdAt: Date;
  reviews: { rating: number }[];
};
type ProductDetailRow = Omit<ProductListRow, 'reviews'> &
  Omit<ProductDto, keyof ProductListItemDto | 'updatedAt' | 'reviewList'> & {
    updatedAt: Date;
    reviews: (ReviewRow | { rating: number })[];
  };

export function isAllowedProductImageUrl(url: string | undefined): url is string {
  try {
    const parsed = new URL(url ?? '');
    return parsed.protocol === 'https:' && parsed.hostname === 'images.unsplash.com';
  } catch {
    return false;
  }
}

export function formatDecimalPrice(value: DecimalLike): string {
  if (typeof value === 'object' && value !== null) return value.toFixed(2);
  if (typeof value === 'number') return value.toFixed(2);
  const [whole, frac = ''] = value.trim().split('.');
  return `${whole}.${frac.padEnd(2, '0').slice(0, 2)}`;
}

export function summarizeReviews(reviews: readonly { rating: number }[]): ProductReviewSummaryDto {
  const count = reviews.length;
  if (count === 0) return { average: null, count: 0 };
  const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
  return { average: Math.round((sum / count) * 100) / 100, count };
}

export function formatRatingLabel({ average, count }: ProductReviewSummaryDto): string {
  if (count === 0 || average === null) return 'No reviews yet';
  return `Rated ${average.toFixed(1)} out of 5 from ${count} ${count === 1 ? 'review' : 'reviews'}`;
}

export function toProductListItemDto(row: ProductListRow): ProductListItemDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: formatDecimalPrice(row.price),
    images: row.images,
    stock: row.stock,
    sku: row.sku,
    createdAt: row.createdAt.toISOString(),
    seller: { id: row.seller.id, name: row.seller.name },
    category: { name: row.category.name, slug: row.category.slug },
    reviews: summarizeReviews(row.reviews),
  };
}

export function toProductDto(row: ProductDetailRow): ProductDto {
  return {
    ...toProductListItemDto(row),
    isActive: row.isActive,
    updatedAt: row.updatedAt.toISOString(),
    sellerId: row.sellerId,
    categoryId: row.categoryId,
    reviewList: row.reviews
      .filter((r): r is ReviewRow => 'id' in r && 'createdAt' in r && 'user' in r)
      .map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt.toISOString(),
        authorName: r.user.name,
      })),
  };
}
