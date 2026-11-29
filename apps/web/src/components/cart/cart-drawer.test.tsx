import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartDrawer } from './cart-drawer';
import { CartLink } from '@/components/shop/nav/cart-link';
import { useCart, useRemoveCartItem, useUpsertCartItem } from '@/lib/use-cart';

jest.mock('@/lib/use-cart', () => ({
  CART_ITEMS_MUTATION_KEY: ['cart-items'], useCart: jest.fn(), useUpsertCartItem: jest.fn(), useRemoveCartItem: jest.fn(),
  useApplyPromotion: () => ({ mutateAsync: jest.fn(), isPending: false }), useRemovePromotion: () => ({ mutateAsync: jest.fn(), isPending: false }),
  cartItemMutationFilter: () => ({ mutationKey: ['cart-items'] }),
}));
jest.mock('./cart-drawer-recommendations', () => ({ CartDrawerRecommendations: () => null }));
jest.mock('@/components/product/use-preview-dialog', () => ({ usePreviewDialog: () => (node: HTMLDialogElement | null) => node?.setAttribute('open', '') }));
const mockCart = jest.mocked(useCart);
const upsert = jest.fn().mockResolvedValue({}); const remove = jest.fn().mockResolvedValue({});
beforeEach(() => { jest.mocked(useUpsertCartItem).mockReturnValue({ mutateAsync: upsert } as unknown as ReturnType<typeof useUpsertCartItem>); jest.mocked(useRemoveCartItem).mockReturnValue({ mutateAsync: remove } as unknown as ReturnType<typeof useRemoveCartItem>); upsert.mockClear(); remove.mockClear(); });
function wrap(ui: React.ReactElement) { const client = new QueryClient({ defaultOptions: { queries: { retry: false } } }); return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>); }

it('opens the cart control without navigating', () => {
  const open = jest.fn();
  render(<CartLink count={2} onOpen={open} />);
  const button = screen.getByRole('button', { name: 'Cart, 2 items' });
  expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  fireEvent.click(button);
  expect(open).toHaveBeenCalledTimes(1);
});

it('shows cart data and lets shoppers change or remove the offer', async () => {
  mockCart.mockReturnValue({ data: { items: [{ id: '1', vendorOfferId: 'offer-1', offerStatus: 'ACTIVE', stockQuantity: 8, product: { name: 'Test product', slug: 'test-product', imageUrl: null, brand: { id: 'brand-1', name: 'Acme', slug: 'acme' }, category: { id: 'category-1', name: 'Home', slug: 'home' } }, vendor: { name: 'Example store' }, quantity: 2, priceCents: 500, lineTotalCents: 1000 }], pricing: { totalCents: 1000, directDiscountCents: 200, automaticDiscountCents: 0, couponDiscountCents: 0, lines: [{ id: 'offer-1', regularUnitPriceCents: 600, directDiscountCents: 200, automaticDiscountCents: 0 }] } }, isPending: false, isError: false } as unknown as ReturnType<typeof useCart>);
  wrap(<CartDrawer signedIn onClose={jest.fn()} />);
  expect(screen.getByText('Test product')).toBeInTheDocument();
  expect(screen.getByText('Sold by Example store')).toBeInTheDocument();
  expect(screen.getByText('Acme')).toBeInTheDocument();
  expect(screen.queryByText('Home')).not.toBeInTheDocument();
  expect(screen.getAllByText('$10.00')).toHaveLength(2);
  expect(screen.getByText('$12.00')).toBeInTheDocument();
  expect(screen.getByText('17% off')).toBeInTheDocument();
  expect(screen.getByText('Discounts applied: $2.00 before tax')).toBeInTheDocument();
  expect(screen.queryByText('This product is included in a special offer')).not.toBeInTheDocument();
  expect(screen.queryByRole('textbox', { name: 'Promotion code' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Proceed to checkout' })).toHaveAttribute('href', '/checkout');
  fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for Test product' }));
  await waitFor(() => expect(upsert).toHaveBeenCalledWith({ vendorOfferId: 'offer-1', quantity: 3, suppressFeedback: true }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove Test product from cart' }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith('offer-1'));
});

it('compares original and discounted prices using the same tax basis', () => {
  mockCart.mockReturnValue({ data: { items: [{ id: '1', vendorOfferId: 'offer-1', offerStatus: 'ACTIVE', stockQuantity: 8, product: { name: 'Taxed item', slug: 'taxed-item', imageUrl: null }, vendor: { name: 'Example store' }, quantity: 1, priceCents: 10509, lineTotalCents: 10509 }], pricing: { totalCents: 10509, directDiscountCents: 1061, automaticDiscountCents: 0, couponDiscountCents: 0, lines: [{ id: 'offer-1', regularUnitPriceCents: 10615, directDiscountCents: 1061, automaticDiscountCents: 0, taxRateBps: 1000, priceIncludesTax: false }] } }, isPending: false, isError: false } as unknown as ReturnType<typeof useCart>);
  wrap(<CartDrawer signedIn onClose={jest.fn()} />);
  expect(screen.getByText('$116.77')).toBeInTheDocument();
  expect(screen.getByText('10% off')).toBeInTheDocument();
});

it('offers visitors a retry for failed cart requests', () => {
  const retry = jest.fn();
  mockCart.mockReturnValue({ isPending: false, isError: true, refetch: retry } as unknown as ReturnType<typeof useCart>);
  const client = new QueryClient();
  render(<QueryClientProvider client={client}><CartDrawer signedIn={false} onClose={jest.fn()} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
});

it('shows a guest cart and its checkout action', () => {
  mockCart.mockReturnValue({ data: { items: [{ id: '1', vendorOfferId: 'offer-1', offerStatus: 'ACTIVE', stockQuantity: 8, product: { id: 'p', name: 'Guest product', slug: 'guest-product', imageUrl: null }, vendor: { name: 'Store' }, quantity: 1, priceCents: 500 }], pricing: { totalCents: 500, directDiscountCents: 0, automaticDiscountCents: 0, couponDiscountCents: 0 } }, isPending: false, isError: false } as unknown as ReturnType<typeof useCart>);
  wrap(<CartDrawer signedIn={false} onClose={jest.fn()} />);
  expect(screen.getByText('Guest product')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Proceed to checkout' })).toHaveAttribute('href', '/checkout');
  expect(useCart).toHaveBeenCalledWith();
});
