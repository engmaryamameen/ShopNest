import { api } from '@/lib/api';
import type { ProductListResponse } from '@/lib/api-types';
import type { HeroFeatures } from './hero-features.types';
import { selectGamingFeatures } from './select-gaming-features';
import { selectHeroCollectionProducts } from './select-hero-collection-products';

function availableProducts(result: PromiseSettledResult<ProductListResponse>) {
  return result.status === 'fulfilled'
    ? result.value.items.filter(
        (product) => product.imageUrl && product.offerId && product.stockQuantity > 0,
      )
    : [];
}

/** Server-side collection previews; an unavailable collection is simply omitted. */
export async function getHeroFeatures(): Promise<HeroFeatures> {
  const [footwearResult, offersResult, gamingResult] = await Promise.allSettled([
    api.listProducts({ category: 'shoes', limit: 100 }),
    api.featuredOffers(),
    api.listProducts({ category: 'gaming', limit: 100 }),
  ]);

  return {
    footwear: selectHeroCollectionProducts(availableProducts(footwearResult)),
    gaming: selectGamingFeatures(availableProducts(gamingResult)),
    discountedOffers: offersResult.status === 'fulfilled'
      ? offersResult.value.items.filter((product): product is typeof product & { compareAtPriceCents: number } =>
          typeof product.compareAtPriceCents === 'number' && product.compareAtPriceCents > product.priceCents,
        )
      : [],
  };
}
