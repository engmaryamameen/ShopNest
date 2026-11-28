/* eslint-disable @next/next/no-img-element -- Use DOM images for cart dialog tests. */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartFeedbackProvider } from './cart-feedback-provider';
import { ProductCartControl } from '../product/product-cart-control';
import { AddToCartButton } from '../shop/add-to-cart-button';
import { OffersList } from '../product/offers-list';
import { ToastProvider } from '../ui/toast';
import { useCartOfferActions } from '@/lib/use-cart-offer-actions';
import { api, ApiError } from '@/lib/api';
import { CART_QUERY_KEY } from '@/lib/use-cart';
import { useUserStore } from '@/store/user.store';
import type { CartResponse, ProductVendorOfferResponse } from '@/lib/api-types';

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

it('opens the product preview immediately without claiming success before the cart is confirmed', async () => {
  const save = jest.mocked(api.upsertCartItem).getMockImplementation()!;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  jest.mocked(api.upsertCartItem).mockImplementation(async (body) => { await gate; return save(body); });
  setup(<Controls withPreview />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Wireless Headset to cart' }));
  const dialog = await screen.findByRole('dialog', { name: 'Your cart' });
  expect(within(dialog).getByText('Wireless Headset')).toBeVisible();
  expect(within(dialog).getByText('ShopNest seller')).toBeVisible();
  expect(screen.queryByText('Adding…')).not.toBeInTheDocument();
  expect(screen.queryByText('Updating your cart…')).not.toBeInTheDocument();
  release();
  await screen.findByRole('dialog', { name: 'Added to cart' });
  await waitFor(() => expect(within(dialog).getByLabelText('Product total')).toHaveTextContent('$19.00'));
});

it('dismisses a pending preview and reports a failed add without claiming success', async () => {
  jest.mocked(api.upsertCartItem).mockRejectedValue(new ApiError(409, 'Stock changed'));
  setup(<Controls withPreview />);
  fireEvent.click(screen.getByRole('button', { name: 'Add Wireless Headset to cart' }));
  expect(await screen.findByText('Stock changed')).toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: 'Added to cart' })).not.toBeInTheDocument();
  expect(screen.queryByRole('dialog', { name: 'Your cart' })).not.toBeInTheDocument();
});
function setup(children = <Controls />) {
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <CartFeedbackProvider>
          <h1>Shop page stays here</h1>
          {children}
        </CartFeedbackProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}
async function add() {
  fireEvent.click(screen.getByRole('button', { name: 'Add Wireless Headset to cart' }));
  const dialog = await screen.findByRole('dialog', { name: 'Added to cart' });
  await waitFor(() =>
    expect(within(dialog).getByLabelText('Product total')).toHaveTextContent('$19.00'),
  );
  return dialog;
}
async function continueShopping(dialog: HTMLElement) {
  fireEvent.click(within(dialog).getByRole('button', { name: 'Continue shopping' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

it('opens a product preview with actual variant, quantity, quoted totals and cart link, preserving the page', async () => {
  setup();
  const dialog = await add();
  expect(within(dialog).getByText('Black')).toBeVisible();
  expect(within(dialog).getByText('ShopNest seller')).toBeVisible();
  expect(within(dialog).getByText('You save $1.00 on this cart')).toBeVisible();
  expect(within(dialog).getByRole('link', { name: 'Review cart and checkout' })).toHaveAttribute(
    'href',
    '/cart',
  );
  expect(within(dialog).getByRole('button', { name: /Decrease quantity/ })).toBeDisabled();
  expect(screen.getByRole('heading', { name: 'Shop page stays here' })).toBeInTheDocument();
  await continueShopping(dialog);
  expect(document.documentElement.style.overflow).not.toBe('hidden');
  expect(showModal).toHaveBeenCalledTimes(1);
});

it('opens on increases, stays in one dialog for in-dialog edits, and does not open on decreases', async () => {
  setup();
  await continueShopping(await add());
  fireEvent.click(screen.getByRole('button', { name: /Increase quantity/ }));
  const dialog = await screen.findByRole('dialog', { name: 'Added to cart' });
  await waitFor(() =>
    expect(within(dialog).getByLabelText('Product total')).toHaveTextContent('$38.00'),
  );
  expect(within(dialog).getByRole('button', { name: /Increase quantity/ })).toBeDisabled();
  fireEvent.click(within(dialog).getByRole('button', { name: /Decrease quantity/ }));
  await waitFor(() =>
    expect(within(dialog).getByLabelText('Product total')).toHaveTextContent('$19.00'),
  );
  fireEvent.click(within(dialog).getByRole('button', { name: /Increase quantity/ }));
  await waitFor(() =>
    expect(within(dialog).getByLabelText('Product total')).toHaveTextContent('$38.00'),
  );
  expect(showModal).toHaveBeenCalledTimes(2);
  await continueShopping(dialog);
  fireEvent.click(screen.getByRole('button', { name: /Decrease quantity/ }));
  await waitFor(() =>
    expect(screen.getByLabelText('Quantity of Wireless Headset in cart')).toHaveTextContent('1'),
  );
  await waitFor(() =>
    expect(screen.getByRole('button', { name: /Increase quantity/ })).toBeEnabled(),
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(showModal).toHaveBeenCalledTimes(2);
});

it('keeps failed additions in the existing error toast and never shows a success preview', async () => {
  jest.mocked(api.upsertCartItem).mockRejectedValue(new ApiError(409, 'Stock changed'));
  setup();
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  expect(await screen.findByText('Stock changed')).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('supports removal from the preview and closes only after the removal succeeds', async () => {
  setup();
  const dialog = await add();
  fireEvent.click(within(dialog).getByRole('button', { name: /Remove .* from cart/ }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(api.removeCartItem).toHaveBeenCalledWith('offer');
  expect(screen.getByRole('button', { name: /to cart/ })).toBeEnabled();
});

it('uses the same preview and synced controls on the full product page', async () => {
  setup(<AddToCartButton name="Wireless Headset" offerId="offer" stockQuantity={3} />);
  await add();
  expect(api.upsertCartItem).toHaveBeenCalledTimes(1);
});

it('uses the same preview from the seller offer list', async () => {
  const offer = {
    id: 'offer',
    priceCents: 2000,
    stockQuantity: 3,
    condition: 'NEW',
    vendor: line.vendor,
  } as ProductVendorOfferResponse;
  setup(<OffersList offers={[offer]} productUrl="/products/headset" />);
  fireEvent.click(screen.getByRole('button', { name: 'Add offer from ShopNest seller to cart' }));
  const dialog = await screen.findByRole('dialog', { name: 'Added to cart' });
  await waitFor(() =>
    expect(within(dialog).getByLabelText('Product total')).toHaveTextContent('$19.00'),
  );
});
