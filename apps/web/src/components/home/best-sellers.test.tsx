import { render, screen } from '@testing-library/react';
import { BestSellers } from './best-sellers';
import type { ProductCardData } from '@/components/product/product.types';

jest.mock('@/components/product/storefront-product-card', () => ({
  StorefrontProductCard: ({ product }: { product: ProductCardData }) => (
    <a href={`/products/${product.slug}`}>{product.name}</a>
  ),
}));

it('hides the section when there are no delivered sales', () => {
  const { container } = render(<BestSellers products={[]} />);
  expect(container).toBeEmptyDOMElement();
});

it('shows the ranked products in shared product cards with the all-best-sellers link', () => {
  const products = Array.from({ length: 6 }, (_, index) => ({ id: `p${index}`, name: `Product ${index}`, slug: `product-${index}`, priceCents: 1000 + index, stockQuantity: 1 }));
  render(<BestSellers products={products} />);
  expect(screen.getAllByRole('link', { name: /^Product/ }).map((link) => link.getAttribute('href'))).toEqual(products.map((product) => `/products/${product.slug}`));
  expect(screen.getByRole('link', { name: 'View all best selling products' })).toHaveAttribute('href', '/shop?collection=best');
  expect(screen.getByRole('button', { name: 'Next products' })).toBeInTheDocument();
});

it('distinguishes a data failure from an empty sales history', () => {
  render(<BestSellers products={null} />);
  expect(screen.getByRole('status')).toHaveTextContent('temporarily unavailable');
});
