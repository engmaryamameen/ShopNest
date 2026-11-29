import { HomeProductRail } from './home-product-rail';
import type { ProductCardData } from '@/components/product/product.types';

export function BestSellers({ products }: { products: ProductCardData[] | null }) {
  return (
    <HomeProductRail
      title={<>Best selling <span className="text-[var(--shopnest-action)]">products</span></>}
      products={products?.slice(0, 6) ?? []}
      href="/shop?collection=best"
      linkLabel="View all best selling products"
      desktopNavigation
      emptyMessage={products === null ? 'Best sellers are temporarily unavailable. Please try again later.' : undefined}
    />
  );
}
