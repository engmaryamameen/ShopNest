import { fireEvent, render, screen, within } from '@testing-library/react';
import { OrdersList } from './orders-list';
import type { OrderResponse } from '@/lib/api-types';

const order = {
  id: '12345678-abcd', createdAt: '2026-11-30T12:00:00Z', status: 'PENDING', totalCents: 3440,
  checkoutDetails: { paymentStatus: 'PAID' },
  items: [
    { id: 'one', productName: 'Gaming headset', quantity: 2, vendorName: 'ShopNest Direct', imageUrl: 'https://example.com/headset.png' },
    { id: 'two', productName: 'Floor fan', quantity: 1, vendorName: 'Home seller', imageUrl: null },
  ],
  vendorOrders: [
    { id: 'v1', status: 'PENDING', vendor: { name: 'ShopNest Direct' }, fulfillmentSnapshot: { method: 'PICKUP' } },
    { id: 'v2', status: 'SHIPPED', vendor: { name: 'Home seller' }, fulfillmentSnapshot: { method: 'DELIVERY' } },
  ],
} as unknown as OrderResponse;

it('renders real order, item, seller and payment information with a details link', () => {
  render(<OrdersList orders={[order]} />);
  const card = screen.getByRole('link', { name: /View order details/ });
  expect(card).toHaveAttribute('href', '/orders/12345678-abcd');
  expect(within(card).getByText('#12345678')).toBeInTheDocument();
  expect(within(card).getByText('$34.40')).toBeInTheDocument();
  expect(within(card).getByText('Gaming headset')).toBeInTheDocument();
  expect(within(card).getByText('Floor fan')).toBeInTheDocument();
  expect(within(card).getByText('Order received')).toBeInTheDocument();
});

it('handles legacy orders without payment or seller information without inventing it', () => {
  render(<OrdersList orders={[{ ...order, checkoutDetails: null, vendorOrders: [] }]} />);
  expect(screen.getByText('Order received')).toBeInTheDocument();
  expect(screen.queryByText('ready to review')).not.toBeInTheDocument();
});

it('provides a useful empty state', () => {
  render(<OrdersList orders={[]} />);
  expect(screen.getByText('No orders yet')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Explore products' })).toHaveAttribute('href', '/shop');
});


it('falls back to a parcel icon if a product image fails to load', () => {
  const { container } = render(<OrdersList orders={[order]} />);
  const image = container.querySelector('img');
  expect(image).not.toBeNull();
  fireEvent.error(image!);
  expect(container.querySelector('img')).toBeNull();
});


it('shows review links only for eligible products supplied by the server', () => {
  render(<OrdersList orders={[order]} reviewable={[{ ...order.items[0], productSlug: 'headset' }]} />);
  expect(screen.getByText('1 product ready to review')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Write a review' })).toHaveAttribute('href', '/products/headset#reviews');
});
