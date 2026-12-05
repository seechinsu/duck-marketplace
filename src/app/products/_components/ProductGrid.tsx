import ProductCard from '@/features/products/components/ProductCard';
import type { ProductListItemDto } from '@/features/products/dto';

export default function ProductGrid({
  products,
  total,
}: {
  products: ProductListItemDto[];
  total: number;
}) {
  return (
    <>
      <p className="mb-6 text-gray-600">
        Showing {products.length} of {total} products
      </p>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </>
  );
}
