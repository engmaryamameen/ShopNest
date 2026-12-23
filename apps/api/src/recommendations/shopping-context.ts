import { categoryAffinity, tokenize } from './content-model';
import type { CatalogDocument } from './content-model';

export type ShoppingContextInput = {
  enabled?: boolean;
  viewedProductIds?: string[];
  clickedProductIds?: string[];
  searchTerms?: string[];
  /** Supplied by the authenticated controller, never accepted from a body. */
  owner?: string | { guestTokenHash: string };
};
export type ShoppingProfile = {
  seeds: CatalogDocument[];
  weights: Map<string, number>;
  reasons: Map<string, string>;
  excluded: Set<string>;
  signals: { purchases: number; cart: number; views: number; clicks: number; searches: number };
};
/** Small, explainable reranking influence; anchor relevance remains dominant. */
export function shoppingAffinity(candidate: CatalogDocument, profile: ShoppingProfile) {
  const words = new Set(tokenize(`${candidate.name} ${candidate.attributes.join(' ')}`));
  let total = 0, denominator = 0;
  for (const seed of profile.seeds) {
    const weight = profile.weights.get(seed.id) ?? 1;
    const seedWords = new Set(tokenize(`${seed.name} ${seed.attributes.join(' ')}`));
    const overlap = [...seedWords].filter(word => words.has(word)).length / Math.max(1, seedWords.size);
    total += weight * (0.6 * categoryAffinity(candidate, seed) + 0.4 * overlap);
    denominator += weight;
  }
  return denominator ? total / denominator : 0;
}
