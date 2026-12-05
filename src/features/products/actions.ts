'use server';

import { revalidatePath } from 'next/cache';
import { createProduct, type CreateProductResult } from './mutations';

export async function createProductAction(input: unknown): Promise<CreateProductResult> {
  const result = await createProduct(input);
  if (result.ok) {
    revalidatePath('/products');
  }
  return result;
}
