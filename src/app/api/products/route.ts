import { NextRequest } from 'next/server';
import { createProductForSeller, requireProductSeller } from '@/features/products/mutations';
import { listProducts } from '@/features/products/queries';
import { listProductsQuerySchema } from '@/features/products/schemas';
import { errorResponse, jsonError, jsonOk, parseJsonBody, zodFieldErrors } from '@/lib/http';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = listProductsQuerySchema.safeParse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
      search: searchParams.get('search') ?? undefined,
      category: searchParams.get('category') ?? undefined,
    });

    if (!parsed.success) {
      return jsonError(400, 'Invalid query parameters', zodFieldErrors(parsed.error));
    }

    const result = await listProducts(parsed.data);
    return jsonOk(result);
  } catch (error) {
    console.error('Products API error:', error);
    return jsonError(500, 'Internal server error');
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireProductSeller();
    if (!auth.ok) {
      return errorResponse(auth.error);
    }

    const body = await parseJsonBody(request);
    if (!body.ok) {
      return body.response;
    }

    const result = await createProductForSeller(auth.user.id, body.data);
    if (!result.ok) {
      return errorResponse(result.error);
    }

    return jsonOk(result.data, 201);
  } catch (error) {
    console.error('Create product error:', error);
    return jsonError(500, 'Internal server error');
  }
}
