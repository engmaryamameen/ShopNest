import { getProductDisplayName } from '@/components/product/product-text';
import type { ProductCardData } from '@/components/product/product.types';

export function heroProductName(product: ProductCardData) {
  return getProductDisplayName(product.name);
}
