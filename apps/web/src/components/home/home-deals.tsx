import type { HeroDiscountedProduct } from './hero-features.types';
import { HomeProductRail } from './home-product-rail';

export function HomeDeals({ products }: { products: HeroDiscountedProduct[] }) {
  return (
    <HomeProductRail
      title={<>Today’s <span className="text-[var(--shopnest-action)]">deals</span></>}
      products={products}
      href="/shop?collection=specials"
      linkLabel="View all deals"
      desktopNavigation
    />
  );
}
