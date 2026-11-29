import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider, useIsMutating } from '@tanstack/react-query';

jest.mock('@tanstack/react-query', () => ({ ...jest.requireActual('@tanstack/react-query'), useIsMutating: jest.fn(() => 0) }));
import { ShoppingCartView } from './shopping-cart-view';
import { useCart, useRemoveCartItem, useUpsertCartItem, type Cart } from '@/lib/use-cart';

jest.mock('@/lib/use-cart', () => ({
  CART_ITEMS_MUTATION_KEY: ['cart-items'],
  cartItemMutationFilter: () => ({ mutationKey: ['cart-items'] }),
  useCart: jest.fn(), useUpsertCartItem: jest.fn(), useRemoveCartItem: jest.fn(),
}));
jest.mock('@/components/cart/cart-drawer-recommendations', () => ({ CartDrawerRecommendations: () => null }));
const update = jest.fn().mockResolvedValue({});
const remove = jest.fn().mockResolvedValue({});
const cart = { items: [{ id: '1', vendorOfferId: 'offer-1', offerStatus: 'ACTIVE', stockQuantity: 8, product: { id: 'p1', name: 'Test product', slug: 'test-product', imageUrl: null }, vendor: { name: 'Example store' }, quantity: 2, priceCents: 500, lineTotalCents: 1000 }], pricing: { totalCents: 1000, directDiscountCents: 200, automaticDiscountCents: 0, couponDiscountCents: 0, lines: [{ id: 'offer-1', regularUnitPriceCents: 600, directDiscountCents: 200, automaticDiscountCents: 0 }] } } as unknown as Cart;

it('shows an editable cart and links to order review', async () => {
  jest.mocked(useCart).mockReturnValue({ data: cart, isFetching: false } as ReturnType<typeof useCart>);
  jest.mocked(useUpsertCartItem).mockReturnValue({ mutateAsync: update } as unknown as ReturnType<typeof useUpsertCartItem>);
  jest.mocked(useRemoveCartItem).mockReturnValue({ mutateAsync: remove } as unknown as ReturnType<typeof useRemoveCartItem>);
  render(<QueryClientProvider client={new QueryClient()}><ShoppingCartView initialCart={cart} /></QueryClientProvider>);
  expect(screen.getByText('Sold by Example store')).toBeInTheDocument();
  expect(screen.getByText('17% off')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Proceed to checkout' })).toHaveAttribute('href', '/checkout');
  fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for Test product' }));
  await waitFor(() => expect(update).toHaveBeenCalledWith({ vendorOfferId: 'offer-1', quantity: 3, suppressFeedback: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove Test product from cart' }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith('offer-1'));
});


it('keeps the price and savings space reserved during an update', () => {
  jest.mocked(useIsMutating).mockReturnValue(1);
  jest.mocked(useCart).mockReturnValue({ data: cart, isFetching: true } as ReturnType<typeof useCart>);
  jest.mocked(useUpsertCartItem).mockReturnValue({ mutateAsync: update } as unknown as ReturnType<typeof useUpsertCartItem>);
  jest.mocked(useRemoveCartItem).mockReturnValue({ mutateAsync: remove } as unknown as ReturnType<typeof useRemoveCartItem>);
  render(<QueryClientProvider client={new QueryClient()}><ShoppingCartView initialCart={cart} /></QueryClientProvider>);
  expect(screen.getByLabelText('Updating price')).toBeInTheDocument();
  expect(screen.getByText('17% off').closest('.invisible')).toBeInTheDocument();
  expect(screen.getByText('Discounts applied: $2.00 before tax')).toBeVisible();
  expect(screen.getByText('Total (2 items)')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Proceed to checkout' })).toHaveAttribute('aria-disabled', 'true');
});


it('keeps confirmed summary values while quantity changes and updates them when refreshed', () => {
  jest.mocked(useUpsertCartItem).mockReturnValue({ mutateAsync: update } as unknown as ReturnType<typeof useUpsertCartItem>);
  jest.mocked(useRemoveCartItem).mockReturnValue({ mutateAsync: remove } as unknown as ReturnType<typeof useRemoveCartItem>);
  jest.mocked(useIsMutating).mockReturnValue(0);
  jest.mocked(useCart).mockReturnValue({ data: cart, isFetching: false } as ReturnType<typeof useCart>);
  const client = new QueryClient();
  const view = render(<QueryClientProvider client={client}><ShoppingCartView initialCart={cart} /></QueryClientProvider>);
  const changed = { ...cart, items: [{ ...cart.items[0], quantity: 3 }], pricing: { ...cart.pricing!, totalCents: 1500, directDiscountCents: 300 } };
  jest.mocked(useIsMutating).mockReturnValue(1);
  jest.mocked(useCart).mockReturnValue({ data: changed, isFetching: true } as ReturnType<typeof useCart>);
  view.rerender(<QueryClientProvider client={client}><ShoppingCartView initialCart={cart} /></QueryClientProvider>);
  expect(screen.getByText('Total (2 items)')).toBeVisible();
  expect(screen.getByText('Discounts applied: $2.00 before tax')).toBeVisible();
  jest.mocked(useIsMutating).mockReturnValue(0);
  jest.mocked(useCart).mockReturnValue({ data: changed, isFetching: false } as ReturnType<typeof useCart>);
  view.rerender(<QueryClientProvider client={client}><ShoppingCartView initialCart={cart} /></QueryClientProvider>);
  expect(screen.getByText('Total (3 items)')).toBeVisible();
  expect(screen.getByText('Discounts applied: $3.00 before tax')).toBeVisible();
});
