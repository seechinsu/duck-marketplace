import 'server-only';
import { Prisma, Role, type User } from '@/generated/prisma/client';
import { getCurrentUser, hasRole } from '@/lib/auth/identity';
import { prisma } from '@/lib/db';
import { zodFieldErrors, type ActionError } from '@/lib/http';
import { toProductDto, type ProductDto } from './dto';
import { productDetailSelect } from './queries';
import { createProductSchema } from './schemas';

export type SellerAuthResult = { ok: true; user: User } | { ok: false; error: ActionError };
export type CreateProductResult =
  { ok: true; data: ProductDto } | { ok: false; error: ActionError };

function conflictField(meta: Record<string, unknown> | undefined): 'sku' | 'slug' | null {
  const target = meta?.target;
  const entries = Array.isArray(target)
    ? target.map(String)
    : typeof target === 'string'
      ? [target]
      : [];
  if (entries.some((entry) => entry.includes('sku'))) return 'sku';
  if (entries.some((entry) => entry.includes('slug'))) return 'slug';
  return null;
}

export async function requireProductSeller(): Promise<SellerAuthResult> {
  const user = await getCurrentUser();
  if (!user)
    return { ok: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } };
  if (!(await hasRole(Role.SELLER, Role.ADMIN))) {
    return { ok: false, error: { code: 'FORBIDDEN', message: 'Seller or admin role required' } };
  }
  return { ok: true, user };
}

export async function createProductForSeller(
  sellerId: string,
  input: unknown,
): Promise<CreateProductResult> {
  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'Invalid product data',
        fieldErrors: zodFieldErrors(parsed.error),
      },
    };
  }

  try {
    const product = await prisma.product.create({
      data: { ...parsed.data, sellerId },
      select: productDetailSelect,
    });
    return { ok: true, data: toProductDto(product) };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        const field = conflictField(error.meta);
        return {
          ok: false,
          error: {
            code: 'CONFLICT',
            message: field
              ? `A product with this ${field} already exists`
              : 'Duplicate SKU or slug',
            fieldErrors: field ? { [field]: [`${field} already exists`] } : undefined,
          },
        };
      }
      if (error.code === 'P2003') {
        return {
          ok: false,
          error: {
            code: 'BAD_REQUEST',
            message: 'Referenced category does not exist',
            fieldErrors: { categoryId: ['Invalid category'] },
          },
        };
      }
    }
    throw error;
  }
}

export async function createProduct(input: unknown): Promise<CreateProductResult> {
  const auth = await requireProductSeller();
  if (!auth.ok) return auth;
  return createProductForSeller(auth.user.id, input);
}
