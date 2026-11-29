import { discoveryParams, filterCount, parseDiscoveryQuery } from './discovery-query';

it('preserves homepage category and old sorting links', () => {
  const query = parseDiscoveryQuery(new URLSearchParams('category=gaming&sortBy=createdAt&sortOrder=desc'));
  expect(query).toEqual({ category: 'gaming', sort: 'newest' });
  expect(discoveryParams(query)).toEqual({ limit: 24, category: 'gaming', sort: 'newest', inStock: 'true' });
});
it('defaults to in-stock products and preserves an explicit request for all products', () => {
  expect(discoveryParams(parseDiscoveryQuery(new URLSearchParams()))).toMatchObject({ inStock: 'true' });
  const all = parseDiscoveryQuery(new URLSearchParams('inStock=false'));
  expect(discoveryParams(all)).toMatchObject({ inStock: 'false' });
  expect(filterCount(all)).toBe(1);
});
it('normalizes unsupported or malformed filters and counts selected sidebar filters', () => {
  const query = parseDiscoveryQuery(new URLSearchParams('collection=limited&discounted=true&minPrice=1000&maxPrice=abc&inStock=no&minRating=8'));
  expect(query).toEqual({ collection: 'limited', discounted: 'true', minPrice: '1000' });
  expect(filterCount(query)).toBe(2);
});

it('preserves multiple ratings and counts each selected value', () => {
  const query = parseDiscoveryQuery(new URLSearchParams('category=beauty,hair&brand=acme,beta&ratings=4,5,4,8'));
  expect(query.ratings).toBe('5,4');
  expect(discoveryParams(query)).toMatchObject({ category: 'beauty,hair', brand: 'acme,beta', ratings: '5,4' });
  expect(filterCount(query)).toBe(6);
});
