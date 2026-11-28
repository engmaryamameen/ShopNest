import { HeroProductRotation } from './hero-product-rotation';
import { HeroCollectionGrid } from './hero-collection-grid';
import { HeroDiscountedOffers } from './hero-discounted-offers';
import { HeroPromotionalBanners } from './hero-promotional-banners';
import type { HeroFeatures as HeroFeaturesData } from './hero-features.types';

export function HeroFeatures({ features }: { features: HeroFeaturesData }) {
  const { footwear = [], gaming, discountedOffers = [] } = features;

  return (
    <section
      aria-label="Explore the ShopNest collections"
      className="relative z-20 mx-auto mt-6 grid max-w-[1440px] gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:-mt-8 lg:grid-cols-[1.08fr_1.08fr_1fr] lg:px-10 xl:-mt-12 xl:px-12"
    >
      {footwear.length > 0 && (
        <HeroProductRotation
          variant="feature"
          title="Find your next pair"
          products={footwear}
          href="/shop?category=shoes"
          actionLabel="Explore footwear"
        />
      )}
      {gaming.length > 0 && (
        <HeroCollectionGrid
          title="Gaming accessories"
          href="/shop?category=gaming-accessories"
          items={gaming}
        />
      )}
      <div
        aria-label="Featured promotions"
        className="grid min-w-0 grid-cols-2 content-start gap-4 sm:col-span-2 sm:grid-cols-4 lg:col-span-1 lg:grid-cols-2"
      >
        <HeroPromotionalBanners />
        {discountedOffers.length > 0 && <HeroDiscountedOffers products={discountedOffers} />}
      </div>
    </section>
  );
}
