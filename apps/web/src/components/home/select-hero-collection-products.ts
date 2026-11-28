import type { ProductCardData } from '@/components/product/product.types';
import type { HeroCollectionProduct } from './hero-features.types';
import { heroProductName } from './hero-product-name';

/** Small, distinct sets of purchasable products keep previews useful and lightweight. */
export function selectHeroCollectionProducts(products: readonly ProductCardData[]): HeroCollectionProduct[] {
  const seen = new Set<string>();
  return products.flatMap((product) => {
    if (!product.imageUrl || !product.offerId || product.stockQuantity <= 0 ||
      !product.slug || !product.name.trim() || /^ERROR:/i.test(product.name) || seen.has(product.id)) {
      return [];
    }
    seen.add(product.id);
    return [{
      id: product.id,
      title: heroProductName(product),
      href: `/products/${product.slug}`,
      imageUrl: product.imageUrl,
    }];
  }).slice(0, 6);
}
