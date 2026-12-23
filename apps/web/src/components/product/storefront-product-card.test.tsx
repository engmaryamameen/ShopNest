/* eslint-disable @next/next/no-img-element -- A DOM image replaces Next Image to test loading failures. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StorefrontProductCard } from './storefront-product-card';
import { WishlistGrid } from '../shop/wishlist-grid';
import { ToastProvider } from '../ui/toast';
import { CartFeedbackProvider } from '../cart/cart-feedback-provider';
import { api, ApiError } from '@/lib/api';
import { useUserStore } from '@/store/user.store';
import { CART_QUERY_KEY } from '@/lib/use-cart';
import type { CartResponse, ProductCardResponse } from '@/lib/api-types';

const mockPush = jest.fn(),
  mockRefresh = jest.fn();
jest.mock('@/components/product/product-card.module.css', () => ({
  card: 'productCard',
  media: 'media',
  information: 'information',
  actions: 'actions',
  footer: 'footer',
}));
jest.mock('@/components/product/review-purchase-banner.module.css', () => ({ root: 'root', banner: 'banner', message: 'message', actions: 'actions', action: 'action', eligible: 'eligible' }));
jest.mock('react-markdown', () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  usePathname: () => '/shop',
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
    api: {
      getProduct: jest.fn(),
      getProductRecommendations: jest.fn(),
      getCart: jest.fn(),
      removeCartItem: jest.fn(),
      upsertCartItem: jest.fn(),
      listWishlist: jest.fn(),
      addToWishlist: jest.fn(),
      removeFromWishlist: jest.fn(),
      listReviews: jest.fn(),
      reviewEligibility: jest.fn(),
    },
  };
});
const product: ProductCardResponse = {
  id: 'product',
  name: 'White Pearl Set',
  slug: 'pearl',
  description: '',
  categoryId: 'jewellery',
  category: { name: 'Jewellery', slug: 'jewellery' },
  brand: null,
  publishStatus: 'PUBLISHED',
  createdAt: '',
  updatedAt: '',
  offerId: 'offer-id',
  priceCents: 1599,
  compareAtPriceCents: null,
  stockQuantity: 3,
  imageUrl: null,
  ratingAverage: 0,
  ratingCount: 0,
};
let client: QueryClient;
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
});
beforeEach(() => {
  jest.clearAllMocks();
  useUserStore.setState({ user: null });
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  jest.mocked(api.getCart).mockResolvedValue({
    id: 'cart',
    userId: null,
    updatedAt: '',
    items: [],
    appliedPromotion: null,
    maxQuantityPerProduct: 10,
  });
  jest.mocked(api.removeCartItem).mockResolvedValue(undefined);
  jest.mocked(api.upsertCartItem).mockResolvedValue({} as never);
  jest.mocked(api.addToWishlist).mockResolvedValue({} as never);
  jest.mocked(api.removeFromWishlist).mockResolvedValue({} as never);
  jest.mocked(api.listWishlist).mockResolvedValue([]);
  jest.mocked(api.getProductRecommendations).mockResolvedValue({ related: [], sameVendor: [] });
  jest.mocked(api.listReviews).mockResolvedValue({ items: [], total: 0, page: 1, limit: 3 });
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'not_purchased' } as never);
});
afterEach(() => client.clear());
function setup(children = <StorefrontProductCard product={product} />) {
  return render(
    <QueryClientProvider client={client}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>,
  );
}
it('keeps cart actions visible and submits the existing offer ID without navigating to the product', async () => {
  setup(<CartFeedbackProvider><StorefrontProductCard product={product} /></CartFeedbackProvider>);
  const purchaseButton = screen.getByRole('button', { name: 'Add White Pearl Set to cart' });
  expect(within(screen.getByTestId('product-card')).getByText('$15.99')).toBeInTheDocument();
  expect(within(purchaseButton).queryByText('$15.99')).not.toBeInTheDocument();
  expect(purchaseButton).toHaveAccessibleDescription('$15.99');
  expect(screen.getAllByText('$15.99')).toHaveLength(1);
  await waitFor(() => expect(purchaseButton).toBeEnabled());
  fireEvent.click(purchaseButton);
  await waitFor(() =>
    expect(api.upsertCartItem).toHaveBeenCalledWith({ vendorOfferId: 'offer-id', quantity: 1 }),
  );
  expect(await screen.findByRole('dialog', { name: /Your cart|Added to cart/ })).toBeInTheDocument();
  expect(mockPush).not.toHaveBeenCalled();
});
it('shows quantities for other offers without changing the wrong selection', async () => {
  const alternative = { id: 'line', vendorOfferId: 'other-offer', quantity: 2, addedAt: '', updatedAt: '', priceCents: 1599, stockQuantity: 3, offerStatus: 'ACTIVE' as const, vendor: { id: 'seller', name: 'Seller', slug: 'seller' }, product: { id: product.id, name: product.name, slug: product.slug, imageUrl: null }, variantLabel: 'Large' };
  const cart = { id: 'cart', userId: null, updatedAt: '', items: [alternative], appliedPromotion: null, maxQuantityPerProduct: 10 };
  jest.mocked(api.getCart).mockResolvedValue(cart);
  client.setQueryData(CART_QUERY_KEY, cart);
  setup(<CartFeedbackProvider><StorefrontProductCard product={product} /></CartFeedbackProvider>);
  fireEvent.click(await screen.findByRole('button', { name: '2 in cart · View cart' }));
  expect(await screen.findByRole('dialog', { name: 'Shopping Cart' })).toBeInTheDocument();
  expect(api.upsertCartItem).not.toHaveBeenCalled();
});
it.each([{ stockQuantity: 0 }, { offerId: null }])(
  'prevents purchases for unavailable products: %j',
  (overrides) => {
    setup(<StorefrontProductCard product={{ ...product, ...overrides }} />);
    expect(screen.getByRole('button', { name: 'White Pearl Set is unavailable' })).toBeDisabled();
    expect(api.upsertCartItem).not.toHaveBeenCalled();
  },
);
it('redirects an unauthenticated cart action to login with the existing return route', async () => {
  jest.mocked(api.upsertCartItem).mockRejectedValue(new ApiError(401, 'Sign in'));
  setup();
  await waitFor(() => expect(screen.getByRole('button', { name: /to cart/ })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  await waitFor(() =>
    expect(mockPush).toHaveBeenCalledWith('/login?returnTo=%2Fproducts%2Fpearl', { scroll: false }),
  );
});
it('announces a failed cart operation without altering the card height or route', async () => {
  jest.mocked(api.upsertCartItem).mockRejectedValue(new ApiError(409, 'Stock changed'));
  setup();
  await waitFor(() => expect(screen.getByRole('button', { name: /to cart/ })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  expect(await screen.findByText('Stock changed')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: /to cart/ })).toBeEnabled());
  expect(mockPush).not.toHaveBeenCalled();
});
it('does not display wishlist hearts or fetch wishlist data on shopping cards', () => {
  setup();
  expect(screen.queryByRole('button', { name: /to wishlist/ })).not.toBeInTheDocument();
  expect(api.listWishlist).not.toHaveBeenCalled();
});
it('preserves the wishlist removal action in the shared shopping card', async () => {
  setup(<WishlistGrid items={[product]} />);
  const heart = screen.getByRole('button', { name: 'Remove from wishlist' });
  expect(heart).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByText('Remove from wishlist')).not.toBeInTheDocument();
  fireEvent.click(heart);
  await waitFor(() => expect(api.removeFromWishlist).toHaveBeenCalledWith(product.id));
  expect(api.addToWishlist).not.toHaveBeenCalled();
});
it('disables repeat cart submissions while the original request is pending', async () => {
  let complete!: (value: never) => void;
  jest.mocked(api.upsertCartItem).mockReturnValue(
    new Promise((resolve) => {
      complete = resolve;
    }),
  );
  setup();
  await waitFor(() => expect(screen.getByRole('button', { name: /to cart/ })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  expect(screen.getByRole('button', { name: /to cart/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  await waitFor(() => expect(api.upsertCartItem).toHaveBeenCalledTimes(1));
  await act(async () => complete({} as never));
});

it('loads a preview on title click, requires a variant choice and adds the selected offer', async () => {
  jest.mocked(api.getProduct).mockResolvedValue({
    ...product,
    images: [],
    attributes: [{ name: 'Material', slug: 'material', value: 'Cotton' }],
    variants: [{ id: 'blue', sku: 'blue-sku', label: 'Color: Blue' }],
    offers: [
      {
        id: 'blue-offer',
        variantId: 'blue',
        condition: 'NEW',
        priceCents: 1800,
        stockQuantity: 4,
        compareAtPriceCents: null,
        vendor: { id: 'seller', name: 'Real Seller', slug: 'real-seller', verified: true },
      },
    ],
  });
  setup(<StorefrontProductCard product={{ ...product, hasVariants: true }} />);
  expect(api.getProduct).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'View details for White Pearl Set' }));
  const modal = await screen.findByRole('dialog', { name: 'Preview White Pearl Set' });
  expect(await within(modal).findByText('Cotton')).toBeVisible();
  expect(
    within(modal).getByRole('button', { name: 'Choose a variant for White Pearl Set' }),
  ).toBeDisabled();
  expect(api.upsertCartItem).not.toHaveBeenCalled();
  fireEvent.change(within(modal).getByRole('combobox', { name: 'Product variant' }), {
    target: { value: 'blue' },
  });
  expect(within(modal).getByText('$18.00')).toBeVisible();
  fireEvent.click(within(modal).getByRole('button', { name: 'Add White Pearl Set to cart' }));
  await waitFor(() =>
    expect(api.upsertCartItem).toHaveBeenCalledWith({ vendorOfferId: 'blue-offer', quantity: 1 }),
  );
  expect(mockPush).not.toHaveBeenCalled();
  fireEvent.click(within(modal).getByRole('button', { name: 'Close product preview' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Preview White Pearl Set' })).not.toBeInTheDocument());
});

it('synchronizes quantity across cards, enforces the stock limit and removes the cart line', async () => {
  useUserStore.setState({
    user: {
      id: 'customer',
      email: 'customer@example.com',
      role: 'CUSTOMER',
      emailVerifiedAt: null,
    },
  });
  const item = {
    id: 'line',
    vendorOfferId: product.offerId!,
    quantity: 1,
    stockQuantity: 2,
    addedAt: '',
    updatedAt: '',
    priceCents: 1599,
    offerStatus: 'ACTIVE' as const,
    vendor: { id: 'vendor', name: 'Seller', slug: 'seller' },
    product: { id: product.id, name: product.name, slug: product.slug, imageUrl: null },
  };
  let current: CartResponse = {
    id: 'cart',
    userId: 'customer',
    updatedAt: '',
    items: [item],
    appliedPromotion: null,
    maxQuantityPerProduct: 10,
  };
  client.setQueryData(CART_QUERY_KEY, current);
  jest.mocked(api.getCart).mockImplementation(async () => current);
  jest.mocked(api.upsertCartItem).mockImplementation(async ({ quantity }) => {
    current = { ...current, items: [{ ...item, quantity }] };
    return {} as never;
  });
  jest.mocked(api.removeCartItem).mockImplementation(async () => {
    current = { ...current, items: [] };
  });
  setup(
    <>
      <StorefrontProductCard product={product} />
      <StorefrontProductCard product={product} />
    </>,
  );
  const cards = screen.getAllByTestId('product-card');
  expect(
    within(cards[0]).getByRole('button', { name: 'Decrease quantity for White Pearl Set' }),
  ).toBeDisabled();
  fireEvent.click(
    within(cards[0]).getByRole('button', { name: 'Increase quantity for White Pearl Set' }),
  );
  await waitFor(() =>
    expect(api.upsertCartItem).toHaveBeenCalledWith({ vendorOfferId: 'offer-id', quantity: 2 }),
  );
  await waitFor(() =>
    expect(
      within(cards[1]).getByLabelText('Quantity of White Pearl Set in cart'),
    ).toHaveTextContent('2'),
  );
  expect(
    within(cards[1]).getByRole('button', { name: 'Increase quantity for White Pearl Set' }),
  ).toBeDisabled();
  await waitFor(() =>
    expect(
      within(cards[0]).getByRole('button', { name: 'Remove White Pearl Set from cart' }),
    ).toBeEnabled(),
  );
  fireEvent.click(
    within(cards[0]).getByRole('button', { name: 'Remove White Pearl Set from cart' }),
  );
  await waitFor(() => expect(api.removeCartItem).toHaveBeenCalledWith('offer-id'));
  await waitFor(() =>
    expect(
      within(cards[1]).getByRole('button', { name: 'Add White Pearl Set to cart' }),
    ).toBeEnabled(),
  );
});

it('uses the server cart limit even when more stock is available', () => {
  useUserStore.setState({
    user: {
      id: 'customer',
      email: 'customer@example.com',
      role: 'CUSTOMER',
      emailVerifiedAt: null,
    },
  });
  client.setQueryData(CART_QUERY_KEY, {
    id: 'cart',
    userId: 'customer',
    maxQuantityPerProduct: 2,
    items: [{ vendorOfferId: product.offerId, quantity: 2, stockQuantity: 50 }],
  });
  setup();
  expect(
    screen.getByRole('button', { name: 'Increase quantity for White Pearl Set' }),
  ).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Decrease quantity for White Pearl Set' }),
  ).toBeEnabled();
});

function cartLine(data: ProductCardResponse, quantity = 1): CartResponse['items'][number] {
  return {
    id: `line-${data.id}`,
    vendorOfferId: data.offerId!,
    quantity,
    stockQuantity: data.stockQuantity,
    addedAt: '',
    updatedAt: '',
    priceCents: data.priceCents,
    offerStatus: 'ACTIVE',
    vendor: { id: 'vendor', name: 'Seller', slug: 'seller' },
    product: { id: data.id, name: data.name, slug: data.slug, imageUrl: data.imageUrl },
  };
}

it.each(['quantity', 'remove'] as const)(
  'isolates pending state and rolls back only the failed %s line during overlapping edits',
  async (operation) => {
    useUserStore.setState({
      user: {
        id: 'customer',
        email: 'customer@example.com',
        role: 'CUSTOMER',
        emailVerifiedAt: null,
      },
    });
    const second = {
      ...product,
      id: 'second',
      name: 'Second product',
      slug: 'second',
      offerId: 'second-offer',
    };
    const third = {
      ...product,
      id: 'third',
      name: 'Third product',
      slug: 'third',
      offerId: 'third-offer',
    };
    const current: CartResponse = {
      id: 'cart',
      userId: 'customer',
      updatedAt: '',
      items: [cartLine(product), cartLine(second)],
      appliedPromotion: null,
      maxQuantityPerProduct: 10,
    };
    client.setQueryData(CART_QUERY_KEY, current);
    jest.mocked(api.getCart).mockImplementation(async () => current);
    let failFirst!: (error: Error) => void;
    let finishSecond!: (value: never) => void;
    const firstRequest = new Promise<never>((_resolve, reject) => {
      failFirst = reject;
    });
    const secondRequest = new Promise<never>((resolve) => {
      finishSecond = resolve;
    });
    jest
      .mocked(api.upsertCartItem)
      .mockImplementation(({ vendorOfferId }) =>
        vendorOfferId === product.offerId ? firstRequest : secondRequest,
      );
    jest.mocked(api.removeCartItem).mockReturnValue(firstRequest);
    setup(
      <>
        <StorefrontProductCard product={product} />
        <StorefrontProductCard product={second} />
        <StorefrontProductCard product={third} />
      </>,
    );
    fireEvent.click(
      screen.getByRole('button', {
        name:
          operation === 'quantity'
            ? 'Increase quantity for White Pearl Set'
            : 'Remove White Pearl Set from cart',
      }),
    );
    await waitFor(() =>
      expect(
        operation === 'quantity' ? api.upsertCartItem : api.removeCartItem,
      ).toHaveBeenCalledTimes(1),
    );
    expect(
      screen.getByRole('button', { name: 'Increase quantity for Second product' }),
    ).toBeEnabled();
    const untouched = screen.getByRole('button', { name: 'Add Third product to cart' });
    expect(untouched).toBeEnabled();
    expect(untouched).toHaveTextContent('Add to cart');
    expect(untouched).toHaveAttribute('aria-busy', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for Second product' }));
    await waitFor(() =>
      expect(api.upsertCartItem).toHaveBeenCalledWith({
        vendorOfferId: 'second-offer',
        quantity: 2,
      }),
    );
    await act(async () => failFirst(new ApiError(409, 'Stock changed')));
    await waitFor(() =>
      expect(screen.getByLabelText('Quantity of White Pearl Set in cart')).toHaveTextContent('1'),
    );
    expect(screen.getByLabelText('Quantity of Second product in cart')).toHaveTextContent('2');
    expect(
      screen.getByRole('button', { name: 'Increase quantity for Second product' }),
    ).toBeDisabled();
    current.items[1] = cartLine(second, 2);
    await act(async () => finishSecond({} as never));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Increase quantity for Second product' }),
      ).toBeEnabled(),
    );
    expect(screen.getByLabelText('Quantity of Second product in cart')).toHaveTextContent('2');
  },
);
