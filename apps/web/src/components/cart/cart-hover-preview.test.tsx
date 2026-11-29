import { fireEvent, render, screen } from '@testing-library/react';
import { CartHoverPreview } from './cart-hover-preview';
import { useCart } from '@/lib/use-cart';

jest.mock('@/lib/use-cart', () => ({ useCart: jest.fn() }));
const mockCart = jest.mocked(useCart);
it('shows up to three real items and opens the cart drawer', () => {
  const items = Array.from({ length: 4 }, (_, i) => ({ id: String(i), product: { name: `Product ${i + 1}`, imageUrl: null }, quantity: 1, priceCents: 500 }));
  mockCart.mockReturnValue({ data: { items, pricing: { totalCents: 2000 } }, isPending: false, isError: false } as unknown as ReturnType<typeof useCart>);
  const open = jest.fn();
  render(<CartHoverPreview signedIn onOpen={open} />);
  expect(screen.getByText('Product 1')).toBeInTheDocument();
  expect(screen.queryByText('Product 4')).not.toBeInTheDocument();
  expect(screen.getByText('+1 more item')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Review cart/ }));
  expect(open).toHaveBeenCalledTimes(1);
});

it('keeps the empty cart preview closed on hover while opening the drawer on click', () => {
  const { CartLink } = require('@/components/shop/nav/cart-link') as typeof import('@/components/shop/nav/cart-link');
  const original = window.matchMedia;
  window.matchMedia = jest.fn().mockReturnValue({ matches: true });
  mockCart.mockReturnValue({ data: { items: [] }, isPending: false, isError: false } as unknown as ReturnType<typeof useCart>);
  const open = jest.fn();
  const { container } = render(<CartLink count={0} signedIn onOpen={open} />);
  const event = new Event('pointerover', { bubbles: true });
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  fireEvent(container.firstElementChild!, event);
  expect(screen.queryByRole('region', { name: 'Cart preview' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cart' }));
  expect(open).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('region', { name: 'Cart preview' })).not.toBeInTheDocument();
  window.matchMedia = original;
});

it('keeps the preview mounted for its exit transition and cancels it when re-entered', () => {
  const { CartLink } = require('@/components/shop/nav/cart-link') as typeof import('@/components/shop/nav/cart-link');
  jest.useFakeTimers();
  const original = window.matchMedia;
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({ matches: query === '(hover: hover)' }));
  mockCart.mockReturnValue({ data: { items: [{ id: '1', product: { name: 'Product', imageUrl: null }, quantity: 1, priceCents: 500 }] }, isPending: false, isError: false } as unknown as ReturnType<typeof useCart>);
  const open = jest.fn();
  const { container, rerender } = render(<CartLink count={1} signedIn onOpen={open} />);
  const target = container.firstElementChild!;
  const enter = () => { const event = new Event('pointerover', { bubbles: true }); Object.defineProperty(event, 'pointerType', { value: 'mouse' }); fireEvent(target, event); };
  enter();
  fireEvent.pointerOut(target);
  expect(screen.getByRole('region', { name: 'Cart preview' })).toBeInTheDocument();
  enter();
  jest.advanceTimersByTime(180);
  expect(screen.getByRole('region', { name: 'Cart preview' })).toBeInTheDocument();
  rerender(<CartLink count={0} signedIn onOpen={open} />);
  expect(screen.queryByRole('region', { name: 'Cart preview' })).not.toBeInTheDocument();
  window.matchMedia = original;
  jest.useRealTimers();
});
