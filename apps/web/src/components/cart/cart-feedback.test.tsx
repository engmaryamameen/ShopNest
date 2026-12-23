/* eslint-disable @next/next/no-img-element -- Use DOM images for cart dialog tests. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartFeedbackProvider } from './cart-feedback-provider';
import { ProductCartControl } from '../product/product-cart-control';
import { AddToCartButton } from '../shop/add-to-cart-button';
import { ToastProvider } from '../ui/toast';
import { useCartOfferActions } from '@/lib/use-cart-offer-actions';
import { api, ApiError } from '@/lib/api';
import { CART_QUERY_KEY } from '@/lib/use-cart';
import { useUserStore } from '@/store/user.store';
import type { CartResponse } from '@/lib/api-types';

jest.mock('./cart-drawer-recommendations', () => ({ CartDrawerRecommendations: () => null }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/products/headset',
}));
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ fill, priority, unoptimized, ...props }: any) => <img alt="" {...props} />,
}));
jest.mock('@/lib/api', () => {
  class ApiError extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
    }
  }
  return {
    ApiError,
    api: { getCart: jest.fn(), upsertCartItem: jest.fn(), removeCartItem: jest.fn() },
  };
});

const line = {
  id: 'line',
  vendorOfferId: 'offer',
  quantity: 1,
  addedAt: '',
  updatedAt: '',
  priceCents: 2000,
  stockQuantity: 3,
  offerStatus: 'ACTIVE' as const,
  vendor: { id: 'seller', name: 'ShopNest seller', slug: 'seller' },
  product: { id: 'product', name: 'Wireless Headset', slug: 'headset', imageUrl: '/headset.webp' },
  variantLabel: 'Black',
};
let current: CartResponse;
let client: QueryClient;
const showModal = jest.fn(function (this: HTMLDialogElement) {
  this.open = true;
});
beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: true }) });
  HTMLDialogElement.prototype.showModal = showModal;
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  current = {
    id: 'cart',
    userId: 'buyer',
    updatedAt: '',
    items: [],
    appliedPromotion: null,
    maxQuantityPerProduct: 2,
  };
  useUserStore.setState({
    user: { id: 'buyer', email: 'buyer@example.com', role: 'CUSTOMER', emailVerifiedAt: null },
  });
  jest.mocked(api.getCart).mockImplementation(async () => current);
  jest.mocked(api.upsertCartItem).mockImplementation(async ({ quantity }) => {
    current = {
      ...current,
      items: [{ ...line, quantity, lineTotalCents: quantity * 1900 }],
      pricing: {
        regularSubtotalCents: quantity * 2000,
        subtotalCents: quantity * 1900,
        directDiscountCents: quantity * 100,
        automaticDiscountCents: 0,
        couponDiscountCents: 0,
        taxCents: 0,
        netCents: quantity * 1900,
        shippingCents: 0,
        totalCents: quantity * 1900,
      },
    };
    return {} as never;
  });
  jest.mocked(api.removeCartItem).mockImplementation(async () => {
    current = { ...current, items: [] };
  });
  client.setQueryData(CART_QUERY_KEY, current);
});
afterEach(() => {
  client.clear();
  useUserStore.setState({ user: null });
});

function Controls({ withPreview = false }: { withPreview?: boolean }) {
  const cart = useCartOfferActions({
    offerId: 'offer',
    stockQuantity: 3,
    returnTo: '/products/headset',
    preview: withPreview ? { name: 'Wireless Headset', imageUrl: '/headset.webp', vendorName: 'ShopNest seller' } : undefined,
  });
  return <ProductCartControl name="Wireless Headset" unavailable={false} {...cart} />;
}

function setup(children = <Controls />) {
  return render(<QueryClientProvider client={client}><ToastProvider><CartFeedbackProvider><h1>Shop page stays here</h1>{children}</CartFeedbackProvider></ToastProvider></QueryClientProvider>);
}

it('shows a stable add preview, then opens the drawer without leaving the page', async () => {
  const save = jest.mocked(api.upsertCartItem).getMockImplementation()!;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  jest.mocked(api.upsertCartItem).mockImplementation(async body => { await gate; return save(body); });
  setup(<Controls withPreview />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Wireless Headset to cart' }));
  const preview = await screen.findByRole('dialog', { name: 'Your cart' });
  expect(within(preview).getByText('Wireless Headset')).toBeVisible();
  expect(within(preview).getByRole('button', { name: /Review cart and checkout/ })).toBeDisabled();
  release();
  await waitFor(() => expect(within(preview).getByRole('heading', { name: 'Added to cart' })).toBeInTheDocument());
  fireEvent.click(within(preview).getByRole('button', { name: /Review cart and checkout/ }));
  const drawer = await screen.findByRole('dialog', { name: 'Shopping Cart' });
  expect(within(drawer).getByRole('link', { name: 'Proceed to checkout' })).toHaveAttribute('href', '/checkout');
  expect(screen.getByRole('heading', { name: 'Shop page stays here' })).toBeInTheDocument();
});

it('dismisses a failed add preview and reports the error', async () => {
  jest.mocked(api.upsertCartItem).mockRejectedValue(new ApiError(409, 'Stock changed'));
  setup(<Controls withPreview />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Wireless Headset to cart' }));
  expect(await screen.findByText('Stock changed')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('keeps a removing item visible until the preview closes and updates every control', async () => {
  setup(<><Controls withPreview /><Controls withPreview /></>);
  fireEvent.click(screen.getAllByRole('button', { name: 'Add Wireless Headset to cart' })[0]);
  const preview = await screen.findByRole('dialog', { name: 'Your cart' });
  await waitFor(() => expect(within(preview).getByLabelText('Quantity of Wireless Headset in cart')).toHaveTextContent('1'));
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  jest.mocked(api.removeCartItem).mockImplementation(async () => { await gate; current = { ...current, items: [] }; });
  fireEvent.click(within(preview).getByRole('button', { name: 'Remove Wireless Headset from cart' }));
  expect(within(preview).getByText('Wireless Headset')).toBeInTheDocument();
  release();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getAllByRole('button', { name: 'Add Wireless Headset to cart' })).toHaveLength(2);
});

it('shares quantity with product details after adding from another product control', async () => {
  setup(<><Controls withPreview /><AddToCartButton name="Wireless Headset" offerId="offer" stockQuantity={3} /></>);
  fireEvent.click(screen.getAllByRole('button', { name: 'Add Wireless Headset to cart' })[0]);
  const preview = await screen.findByRole('dialog', { name: 'Your cart' });
  await waitFor(() => expect(within(preview).getByLabelText('Quantity of Wireless Headset in cart')).toHaveTextContent('1'));
  fireEvent.click(within(preview).getByRole('button', { name: 'Continue shopping' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getAllByLabelText('Quantity of Wireless Headset in cart')).toHaveLength(2);
});

it('animates outside-click dismissal before removing the preview', async () => {
  const original = window.matchMedia;
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: jest.fn().mockReturnValue({ matches: false }) });
  setup(<Controls withPreview />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Wireless Headset to cart' }));
  const preview = await screen.findByRole('dialog', { name: /Your cart|Added to cart/ });
  await waitFor(() => expect(within(preview).getByRole('heading', { name: 'Added to cart' })).toBeInTheDocument());
  fireEvent.click(preview);
  expect(preview).toHaveAttribute('data-closing', 'true');
  expect(preview).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: original });
});
