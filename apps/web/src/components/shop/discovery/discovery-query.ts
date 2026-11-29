export type DiscoveryQuery = {
  q?: string; category?: string; brand?: string; vendor?: string; minPrice?: string; maxPrice?: string;
  discounted?: string; inStock?: string; minRating?: string; ratings?: string; collection?: string; sort?: string;
};
const allowed = ['q', 'category', 'brand', 'vendor', 'minPrice', 'maxPrice', 'discounted', 'inStock', 'minRating', 'ratings', 'collection', 'sort'] as const;
const sorts = ['best', 'newest', 'price-asc', 'price-desc', 'name-asc'];
export function parseDiscoveryQuery(params: URLSearchParams): DiscoveryQuery {
  const result: DiscoveryQuery = {};
  for (const key of allowed) { const value = params.get(key)?.trim(); if (value) result[key] = value; }
  if (!result.sort && params.get('sortBy')) {
    const by = params.get('sortBy'); const order = params.get('sortOrder');
    result.sort = by === 'priceCents' ? (order === 'desc' ? 'price-desc' : 'price-asc') : by === 'name' ? 'name-asc' : 'newest';
  }
  if (result.sort && !sorts.includes(result.sort)) delete result.sort;
  if (result.collection && !['best', 'specials', 'limited'].includes(result.collection)) delete result.collection;
  if (result.discounted !== 'true') delete result.discounted;
  if (result.inStock !== 'true' && result.inStock !== 'false') delete result.inStock;
  for (const key of ['minPrice', 'maxPrice'] as const) if (result[key] && (!/^\d+$/.test(result[key]!) || Number(result[key]) > 100000000)) delete result[key];
  if (result.minPrice && result.maxPrice && Number(result.minPrice) > Number(result.maxPrice)) { delete result.minPrice; delete result.maxPrice; }
  if (result.minRating && !/^[1-5]$/.test(result.minRating)) delete result.minRating;
  if (result.ratings) {
    const ratings = [...new Set(result.ratings.split(',').filter(value => /^[1-5]$/.test(value)))].sort((a, b) => Number(b) - Number(a));
    result.ratings = ratings.length ? ratings.join(',') : undefined;
  }
  return result;
}
export function discoveryParams(query: DiscoveryQuery): Record<string, string | number> {
  const result: Record<string, string | number> = { limit: 24 };
  for (const key of allowed) if (query[key]) result[key] = query[key]!;
  if (!query.inStock) result.inStock = 'true';
  return result;
}
export function filterCount(query: DiscoveryQuery) {
  return ['discounted', 'minRating'].filter((key) => Boolean(query[key as keyof DiscoveryQuery])).length
    + (query.inStock === 'false' ? 1 : 0) + (query.minPrice || query.maxPrice ? 1 : 0)
    + ['category', 'brand', 'vendor', 'ratings'].reduce((total, key) => total + (query[key as keyof DiscoveryQuery]?.split(',').filter(Boolean).length ?? 0), 0);
}
