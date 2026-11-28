/* eslint-disable @next/next/no-img-element -- Native images let tests verify the shared fallback. */
import { fireEvent, render, screen } from '@testing-library/react';
import { ProductCard } from './product-card';
import type { ProductCardData } from './product.types';

jest.mock('./product-card.module.css', () => ({}));
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({
    fill,
    priority,
    unoptimized,
    ...props
  }: {
    fill?: boolean;
    priority?: boolean;
    unoptimized?: boolean;
  }) => <img alt="" {...props} />,
}));

const product: ProductCardData = {
  id: 'product',
  name: 'Amazon Brand - Shoes &amp; Accessories',
  slug: 'shoes',
  priceCents: 800,
  compareAtPriceCents: 1000,
  stockQuantity: 2,
  offerId: 'offer',
  imageUrl: '/shoe.jpg',
};

it('renders the shared product information with decoded names, real savings and the product route', () => {
  render(<ProductCard product={product} />);
  const link = screen.getByRole('link', { name: 'Shoes & Accessories' });
  const card = screen.getByTestId('product-card');
  expect(link).toHaveAttribute('href', '/products/shoes');
  expect(card).toHaveTextContent('20% off');
  expect(card).toHaveTextContent('Original price $10.00');
});

it('does not fabricate savings for regular-priced or sold-out products', () => {
  const view = render(<ProductCard product={{ ...product, compareAtPriceCents: 700 }} />);
  expect(screen.queryByText(/Save/)).not.toBeInTheDocument();
  expect(screen.queryByText('off')).not.toBeInTheDocument();
  view.rerender(<ProductCard product={{ ...product, stockQuantity: 0 }} />);
  expect(screen.queryByText(/Save/)).not.toBeInTheDocument();
});

it('shows the real brand after the name and omits the product description', () => {
  render(
    <ProductCard
      product={{
        ...product,
        brand: { name: 'Shoes &amp; Co' },
        description: 'A long product description.',
      }}
    />,
  );
  expect(screen.getByText('Shoes & Co')).toBeVisible();
  expect(screen.queryByText('A long product description.')).not.toBeInTheDocument();
});

it('handles an unpriced product and a failed image without showing misleading prices', () => {
  render(<ProductCard product={{ ...product, offerId: null, priceCents: 0 }} />);
  expect(screen.getByText('Not priced')).toBeVisible();
  expect(screen.queryByText('$0.00')).not.toBeInTheDocument();
  expect(screen.queryByText(/Save/)).not.toBeInTheDocument();
  fireEvent.error(document.querySelector('img')!);
  expect(screen.getByText('Image unavailable')).toBeVisible();
});

it('keeps optional action buttons outside the product link', () => {
  const action = jest.fn();
  render(<ProductCard product={product} actions={<button onClick={action}>Add to cart</button>} />);
  const button = screen.getByRole('button', { name: 'Add to cart' });
  expect(button.closest('a')).toBeNull();
  fireEvent.click(button);
  expect(action).toHaveBeenCalledTimes(1);
});

it('uses stored seller approval and real review and sales counts without inventing a badge', () => {
  const vendor = { id: 'seller', name: 'Camera Shop', slug: 'camera-shop', verified: true };
  const view = render(
    <ProductCard
      product={{ ...product, vendor, ratingAverage: 4.5, ratingCount: 8, soldCount: 21 }}
    />,
  );
  expect(screen.getByLabelText('Verified seller')).toBeVisible();
  expect(screen.getByLabelText('4.5 out of 5 stars, 8 reviews')).toBeVisible();
  expect(screen.getByText('· 21 sold')).toBeVisible();
  view.rerender(<ProductCard product={{ ...product, vendor: { ...vendor, verified: false } }} />);
  expect(screen.queryByLabelText('Verified seller')).not.toBeInTheDocument();
});
