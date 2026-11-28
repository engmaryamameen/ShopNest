import { calculateDiscountPercentage } from '@/lib/format-price';
import type { ProductCardData } from './product.types';

export function getProductCardPricing(product: ProductCardData, priceAvailable?: boolean) {
  const hasPrice = priceAvailable ?? Boolean(product.offerId);
  const original = product.compareAtPriceCents;
  const discounted = hasPrice && product.stockQuantity > 0 &&
    typeof original === 'number' && original > product.priceCents;
  return {
    hasPrice,
    discountPercent: discounted ? calculateDiscountPercentage(product.priceCents, original) : null,
    savingsCents: discounted ? original - product.priceCents : 0,
  };
}
