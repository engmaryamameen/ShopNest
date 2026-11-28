import type { ProductCardData } from '@/components/product/product.types';
import { selectHeroCollectionProducts } from './select-hero-collection-products';

const product: ProductCardData = {
  id: 'shoe', name: 'Black shoes', slug: 'black-shoes', priceCents: 1000,
  stockQuantity: 3, imageUrl: '/shoe.jpg', offerId: 'offer',
};

it('limits previews to six distinct purchasable products with real images and routes', () => {
  const items = selectHeroCollectionProducts([
    { ...product, id: 'missing-image', imageUrl: null },
    { ...product, id: 'sold-out', stockQuantity: 0 },
    { ...product, id: 'missing-offer', offerId: null },
    { ...product, id: 'invalid-name', name: 'ERROR:#REF!' },
    product, product,
    ...Array.from({ length: 8 }, (_, i) => ({ ...product, id: `shoe-${i}` })),
  ]);
  expect(items).toHaveLength(6);
  expect(items[0]).toEqual({ id: 'shoe', title: 'Black shoes', href: '/products/black-shoes', imageUrl: '/shoe.jpg' });
  expect(new Set(items.map(({ id }) => id)).size).toBe(6);
});
