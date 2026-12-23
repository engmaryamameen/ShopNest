import { render, screen } from '@testing-library/react';
import { HomeDeals } from './home-deals';

jest.mock('@/components/product/product-preview-image', () => ({ ProductPreviewImage: () => <span /> }));
jest.mock('@/components/product/product-preview-modal', () => ({ ProductPreviewModal: () => null }));
jest.mock('@/components/product/product-card.module.css', () => ({}));
jest.mock('@/lib/use-cart', () => ({ useCart: () => ({ data: { items: [] } }) }));
jest.mock('@/components/cart/cart-feedback-context', () => ({ useCartFeedback: () => ({ openCart: jest.fn() }) }));
jest.mock('@/components/product/use-product-card-actions', () => ({
  useProductCardActions: () => ({ saved: false, cartPending: false, wishlistPending: false,
    addToCart: jest.fn(), toggleWishlist: jest.fn(), notice: null }),
}));

it('shows actual prices and savings with product links and a working all-deals destination', () => {
  render(<HomeDeals products={[{
    id: 'product', name: 'Gaming Controller', slug: 'controller', offerId: 'offer',
    priceCents: 800, compareAtPriceCents: 1000, stockQuantity: 3, imageUrl: '/controller.jpg',
  }]} />);
  expect(screen.getByRole('heading', { name: 'Today’s deals' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'View all deals' })).toHaveAttribute('href', '/shop?collection=specials');
  expect(screen.getByRole('button', { name: 'View details for Gaming Controller' })).toBeVisible();
  const card = screen.getByTestId('product-card');
  expect(card).toHaveTextContent('20% off');
  expect(card).toHaveTextContent('$10.00');
  expect(screen.getByRole('button', { name: 'Add Gaming Controller to cart' })).toBeVisible();
});

it('omits the section when there are no current deals', () => {
  const { container } = render(<HomeDeals products={[]} />);
  expect(container).toBeEmptyDOMElement();
});
