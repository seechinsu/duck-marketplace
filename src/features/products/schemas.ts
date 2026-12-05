import { z } from 'zod';
import { slugify } from '@/lib/slugify';

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 12;
export const MAX_LIMIT = 48;
export const MAX_SEARCH_LENGTH = 100;
export const MAX_IMAGES = 10;

const SLUG_RE = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const POSITIVE_INT_RE = /^\d+$/;
const DECIMAL_PRICE_RE = /^\d+(?:\.\d{1,2})?$/;

function positiveIntParam(defaultValue: number, max?: number) {
  const schema = max !== undefined ? z.number().int().min(1).max(max) : z.number().int().min(1);
  return z.preprocess((value) => {
    if (value === undefined || value === null) return defaultValue;
    if (typeof value === 'number') return value;
    if (typeof value === 'string' && POSITIVE_INT_RE.test(value.trim()))
      return Number(value.trim());
    return value;
  }, schema);
}

const optionalTrimmedString = (schema: z.ZodString) =>
  z.preprocess((value) => {
    if (value === undefined || value === null) return undefined;
    if (typeof value === 'string') return value.trim() || undefined;
    return value;
  }, schema.optional());

export const listProductsQuerySchema = z.object({
  page: positiveIntParam(DEFAULT_PAGE),
  limit: positiveIntParam(DEFAULT_LIMIT, MAX_LIMIT),
  search: optionalTrimmedString(z.string().max(MAX_SEARCH_LENGTH)),
  category: optionalTrimmedString(
    z.string().max(100).regex(SLUG_RE, 'Category must be a valid slug'),
  ),
});

export type ListProductsQuery = z.output<typeof listProductsQuerySchema>;

const priceSchema = z.union([z.string(), z.number()]).transform((value, ctx) => {
  const raw =
    typeof value === 'number' ? (Number.isFinite(value) ? String(value) : '') : value.trim();
  if (!DECIMAL_PRICE_RE.test(raw)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Price must be a finite positive decimal with at most 2 decimals',
    });
    return z.NEVER;
  }
  const [whole, frac = ''] = raw.split('.');
  const normalizedWhole = whole.replace(/^0+(?=\d)/, '');
  const normalizedFrac = frac.padEnd(2, '0');
  if ((normalizedWhole === '0' && normalizedFrac === '00') || normalizedWhole.length > 8) {
    ctx.addIssue({
      code: 'custom',
      message: 'Price must be greater than 0 and within Decimal(10, 2)',
    });
    return z.NEVER;
  }
  return `${normalizedWhole}.${normalizedFrac}`;
});

const httpsUrlSchema = z.url({ protocol: /^https$/i, error: 'Image must be a valid https URL' });

export const createProductSchema = z
  .object({
    name: z.string().trim().min(1, 'Name is required').max(200),
    slug: optionalTrimmedString(
      z.string().max(200).regex(SLUG_RE, 'Slug must be a valid URL slug'),
    ),
    description: z.string().trim().min(1, 'Description is required').max(5000),
    price: priceSchema,
    stock: z.number().int().min(0).max(2_147_483_647).default(0),
    sku: z.string().trim().min(1, 'SKU is required').max(100),
    categoryId: z.string().trim().min(1, 'Category is required').max(100),
    images: z.array(httpsUrlSchema).max(MAX_IMAGES).default([]),
  })
  .transform((data, ctx) => {
    const slug = data.slug ?? slugify(data.name);
    if (!slug) {
      ctx.addIssue({
        code: 'custom',
        path: ['slug'],
        message: 'Unable to generate a valid slug from name',
      });
      return z.NEVER;
    }
    return { ...data, slug };
  });

export type CreateProductInput = z.input<typeof createProductSchema>;
export type ParsedCreateProductInput = z.output<typeof createProductSchema>;
