import type { ProductCardData } from '@/components/product/product.types';
import { selectGamingFeatures } from './select-gaming-features';

function product(name: string, overrides: Partial<ProductCardData> = {}): ProductCardData {
  return {
    id: name,
    name,
    slug: name.toLowerCase().replaceAll(' ', '-'),
    offerId: 'offer',
    priceCents: 1000,
    stockQuantity: 2,
    imageUrl: '/images/product.jpg',
    ...overrides,
  };
}

it('selects distinct available gaming items without mistaking controller accessories for controllers', () => {
  const items = selectGamingFeatures([
    product('Unavailable Gaming Headset', { stockQuantity: 0 }),
    product('Gaming Headset'),
    product('Controller Thumb Grips'),
    product('Xbox One Wired Controller'),
    product('Xbox Dual Charging Station'),
    product('Play and Charge Kit'),
  ]);
  expect(items.map(({ label }) => label)).toEqual(['Headsets', 'Controller', 'Charging docks', 'Charge kit']);
  expect(items[0].products[0].title).toBe('Gaming Headset');
  expect(items[1].products[0].href).toBe('/products/xbox-one-wired-controller');
});

it('omits missing or unpurchasable selections instead of substituting unrelated products', () => {
  expect(selectGamingFeatures([
    product('Gaming Headset', { imageUrl: null }),
    product('Xbox One Wired Controller', { offerId: null }),
    product('Controller Charging Cable'),
    product('Face Mask'),
    product('Play and Charge Kit'),
  ]).map(({ label }) => label)).toEqual(['Charge kit']);
});

it('collects multiple matching products for rotation while keeping gaming groups separate', () => {
  const items = selectGamingFeatures([
    product('Gaming Headset Purple'),
    product('Gaming Headset Red'),
    product('Xbox One Wired Controller'),
    product('Controller Charging Cable'),
  ]);
  expect(items[0].products.map(({ title }) => title)).toEqual(['Gaming Headset Purple', 'Gaming Headset Red']);
  expect(items[1].products).toHaveLength(1);
});
