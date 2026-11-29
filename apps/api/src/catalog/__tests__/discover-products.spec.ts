import { BadRequestException } from '@nestjs/common';
import { narrowCategorySubtrees, paginateDiscovery } from '../discover-products';

it('lets selected subcategories narrow a parent while combining separate branches', () => {
  expect(narrowCategorySubtrees([
    ['electronics', 'computers', 'laptops', 'phones'],
    ['computers', 'laptops'],
    ['projectors'],
    ['fashion', 'shoes'],
  ])).toEqual(['computers', 'laptops', 'projectors', 'fashion', 'shoes']);
});

type Item = { id: string; name: string; priceCents: number; createdAt: string; soldUnits: number };
const products: Item[] = [
  { id: 'a', name: 'B', priceCents: 400, createdAt: '2026-01-01T00:00:00Z', soldUnits: 2 },
  { id: 'b', name: 'A', priceCents: 100, createdAt: '2026-01-02T00:00:00Z', soldUnits: 3 },
  { id: 'c', name: 'C', priceCents: 100, createdAt: '2026-01-02T00:00:00Z', soldUnits: 2 },
  { id: 'd', name: 'D', priceCents: 900, createdAt: '2026-01-03T00:00:00Z', soldUnits: 1 },
];

it.each([
  ['price-asc', ['b', 'c', 'a', 'd']], ['price-desc', ['d', 'a', 'b', 'c']],
  ['newest', ['d', 'b', 'c', 'a']], ['name-asc', ['b', 'a', 'c', 'd']], ['best', ['b', 'a', 'c', 'd']],
] as const)('paginates %s consistently across ties', (sort, expected) => {
  const first = paginateDiscovery(products, { sort, limit: 2 });
  const second = paginateDiscovery(products, { sort, limit: 2, cursor: first.nextCursor! });
  expect([...first.items, ...second.items].map((item) => item.id)).toEqual(expected);
  expect(second.nextCursor).toBeNull(); expect(first.total).toBe(4);
});

it('rejects cursors from different filters and malformed cursors', () => {
  const first = paginateDiscovery(products, { sort: 'price-asc', brand: 'one', limit: 1 });
  expect(() => paginateDiscovery(products, { sort: 'price-asc', brand: 'two', cursor: first.nextCursor! })).toThrow(BadRequestException);
  expect(() => paginateDiscovery(products, { cursor: 'broken' })).toThrow(BadRequestException);
});

it('continues from the cursor even when the preceding product disappears', () => {
  const first = paginateDiscovery(products, { sort: 'price-asc', limit: 1 });
  const second = paginateDiscovery(products.filter((item) => item.id !== 'b'), { sort: 'price-asc', limit: 1, cursor: first.nextCursor! });
  expect(second.items[0].id).toBe('c');
});

it('puts matching product names ahead of description-only matches in search suggestions', () => {
  const matches = [
    { ...products[0], name: 'Face steamer for skin' },
    { ...products[1], name: 'Headphones with microphone' },
    { ...products[2], name: 'Skin care set', brand: { name: 'Healthy Living' } },
    { ...products[3], name: 'A pair of headphones' },
  ];
  const first = paginateDiscovery(matches, { q: 'hea', sort: 'relevance', limit: 2 });
  const second = paginateDiscovery(matches, { q: 'hea', sort: 'relevance', limit: 2, cursor: first.nextCursor! });
  expect([...first.items, ...second.items].map((item) => item.id)).toEqual(['b', 'd', 'c', 'a']);
});
