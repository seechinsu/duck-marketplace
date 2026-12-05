import 'server-only';
import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/db';
import {
  toProductDto,
  toProductListItemDto,
  type PaginatedProductsDto,
  type ProductDto,
} from './dto';
import type { ListProductsQuery } from './schemas';

export const productListSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
  price: true,
  images: true,
  stock: true,
  sku: true,
  createdAt: true,
  seller: { select: { id: true, name: true } },
  category: { select: { name: true, slug: true } },
  reviews: { select: { rating: true } },
} satisfies Prisma.ProductSelect;

export const productDetailSelect = {
  ...productListSelect,
  isActive: true,
  updatedAt: true,
  sellerId: true,
  categoryId: true,
  reviews: {
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      user: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.ProductSelect;

export async function listProducts(query: ListProductsQuery): Promise<PaginatedProductsDto> {
  const { page, limit, search, category } = query;
  const where: Prisma.ProductWhereInput = { isActive: true, deletedAt: null };
  if (category) where.category = { slug: category };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: productListSelect,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: rows.map(toProductListItemDto),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getProductBySlug(slug: string): Promise<ProductDto | null> {
  const normalized = slug.trim();
  if (!normalized) return null;
  const row = await prisma.product.findFirst({
    where: { slug: normalized, isActive: true, deletedAt: null },
    select: productDetailSelect,
  });
  return row && row.isActive ? toProductDto(row) : null;
}
