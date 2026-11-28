import type { FeaturedOfferCandidate } from '../select-featured-offers';
import { selectFeaturedOffers } from '../select-featured-offers';

function product(id: string, overrides: Partial<FeaturedOfferCandidate> = {}): FeaturedOfferCandidate {
  return {
    id,
    name: `Electronics ${id}`,
    slug: id,
    offerId: `offer-${id}`,
    priceCents: 1000,
    compareAtPriceCents: 1200,
    stockQuantity: 2,
    imageUrl: '/images/product.jpg',
    ...overrides,
  };
}

it('selects the largest real monetary saving without changing the catalog order', () => {
  const products = [
    product('first'),
    product('largest', { priceCents: 1799, compareAtPriceCents: 2500 }),
    product('last', { priceCents: 100, compareAtPriceCents: 700 }),
  ];
  const selected = selectFeaturedOffers(products);
  expect(selected.map(({ id }) => id)).toEqual(['largest', 'last', 'first']);
  expect(selected[0].compareAtPriceCents - selected[0].priceCents).toBe(701);
  expect(products.map(({ id }) => id)).toEqual(['first', 'largest', 'last']);
});

it('omits unavailable, undiscounted and invalid offers instead of advertising fake savings', () => {
  expect(selectFeaturedOffers([
    product('no-image', { imageUrl: null }),
    product('no-offer', { offerId: null }),
    product('sold-out', { stockQuantity: 0 }),
    product('no-discount', { compareAtPriceCents: null }),
    product('equal', { compareAtPriceCents: 1000 }),
    product('higher', { priceCents: 1300 }),
    product('invalid-price', { priceCents: NaN }),
    product('invalid-original', { compareAtPriceCents: Infinity }),
    product('invalid-name', { name: 'ERROR:#REF!' }),
  ])).toEqual([]);
  expect(selectFeaturedOffers([])).toEqual([]);
});

it('keeps the rotation small and excludes duplicate catalog entries', () => {
  const items = Array.from({ length: 8 }, (_, i) => product(String(i)));
  const selected = selectFeaturedOffers([items[0], ...items]);
  expect(selected).toHaveLength(6);
  expect(new Set(selected.map(({ id }) => id)).size).toBe(6);
});

it('shows a mix of discounted categories before repeating a category', () => {
  const selected = selectFeaturedOffers([
    ...Array.from({ length: 6 }, (_, i) => product(`headset-${i}`, {
      category: { slug: 'gaming' }, compareAtPriceCents: 2000 + i,
    })),
    product('shampoo', { category: { slug: 'beauty' }, compareAtPriceCents: 1100 }),
    product('cereal', { category: { slug: 'groceries' }, compareAtPriceCents: 1050 }),
  ]);
  expect(selected.slice(0, 3).map(({ category }) => category?.slug)).toEqual(['gaming', 'beauty', 'groceries']);
  expect(selected).toHaveLength(6);
});
