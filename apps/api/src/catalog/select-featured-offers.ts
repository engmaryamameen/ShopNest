export interface FeaturedOfferCandidate {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  offerId?: string | null;
  stockQuantity: number;
  priceCents: number;
  compareAtPriceCents?: number | null;
  category?: { slug: string } | null;
}

export function isDiscountedOffer<T extends FeaturedOfferCandidate>(
  product: T,
): product is T & { compareAtPriceCents: number } {
  return Boolean(product.offerId && product.slug && product.name.trim()) &&
    !/^ERROR:/i.test(product.name) && product.stockQuantity > 0 &&
    Number.isSafeInteger(product.priceCents) && product.priceCents >= 0 &&
    typeof product.compareAtPriceCents === 'number' &&
    Number.isSafeInteger(product.compareAtPriceCents) && product.compareAtPriceCents > product.priceCents;
}

/** Prefer one live deal per category before filling remaining slots with other offers. */
export function selectFeaturedOffers<T extends FeaturedOfferCandidate>(
  products: readonly T[],
): Array<T & { compareAtPriceCents: number }> {
  const seen = new Set<string>();
  const discounted = products
    .filter(isDiscountedOffer)
    .filter((product) => Boolean(product.imageUrl))
    .filter((product) => {
      if (seen.has(product.id)) return false;
      seen.add(product.id);
      return true;
    })
    .sort((a, b) =>
      (b.compareAtPriceCents - b.priceCents) - (a.compareAtPriceCents - a.priceCents),
    );
  const categories = new Set<string>();
  const primary: typeof discounted = [];
  const remaining: typeof discounted = [];
  for (const product of discounted) {
    const category = product.category?.slug ?? 'uncategorized';
    if (categories.has(category)) remaining.push(product);
    else {
      categories.add(category);
      primary.push(product);
    }
  }
  return [...primary, ...remaining].slice(0, 6);
}
