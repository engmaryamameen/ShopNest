import type { ProductCardResponse } from '@/lib/api-types';
import { StorefrontProductCard } from '@/components/product/storefront-product-card';
import { ProductGridLayout } from '@/components/product/product-grid-layout';

export function ProductGrid({ products }: { products: ProductCardResponse[] }) {
  if (products.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500 text-lg">No products found.</p>
      </div>
    );
  }

  return (
    <ProductGridLayout>
      {products.map((product) => (
        <StorefrontProductCard key={product.id} product={product} showCategory />
      ))}
    </ProductGridLayout>
  );
}
