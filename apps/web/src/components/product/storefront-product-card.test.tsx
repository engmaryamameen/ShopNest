/* eslint-disable @next/next/no-img-element -- A DOM image replaces Next Image to test loading failures. */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StorefrontProductCard } from './storefront-product-card';
import { WishlistGrid } from '../shop/wishlist-grid';
import { ToastProvider } from '../ui/toast';
import { api, ApiError } from '@/lib/api';
import { useUserStore } from '@/store/user.store';
import type { ProductCardResponse } from '@/lib/api-types';

const mockPush = jest.fn(),
  mockRefresh = jest.fn();
jest.mock('@/components/product/product-card.module.css', () => ({
  card: 'productCard',
  media: 'media',
  information: 'information',
  actions: 'actions',
  footer: 'footer',
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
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
      upsertCartItem: jest.fn(),
      listWishlist: jest.fn(),
      addToWishlist: jest.fn(),
      removeFromWishlist: jest.fn(),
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
  jest.mocked(api.upsertCartItem).mockResolvedValue({} as never);
  jest.mocked(api.addToWishlist).mockResolvedValue({} as never);
  jest.mocked(api.removeFromWishlist).mockResolvedValue({} as never);
  jest.mocked(api.listWishlist).mockResolvedValue([]);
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
  setup();
  const purchaseButton = screen.getByRole('button', { name: 'Add White Pearl Set to cart' });
  expect(within(purchaseButton).getByText('$15.99')).toBeInTheDocument();
  expect(purchaseButton).toHaveAccessibleDescription('$15.99');
  expect(screen.getAllByText('$15.99')).toHaveLength(1);
  fireEvent.click(purchaseButton);
  await waitFor(() =>
    expect(api.upsertCartItem).toHaveBeenCalledWith({ vendorOfferId: 'offer-id', quantity: 1 }),
  );
  expect(await screen.findByText('Added to cart')).toBeInTheDocument();
  expect(mockPush).not.toHaveBeenCalled();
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
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/login?returnTo=%2Fproducts%2Fpearl'));
});
it('announces a failed cart operation without altering the card height or route', async () => {
  jest.mocked(api.upsertCartItem).mockRejectedValue(new ApiError(409, 'Stock changed'));
  setup();
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  expect(await screen.findByText('Stock changed')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /to cart/ })).toBeEnabled();
  expect(mockPush).not.toHaveBeenCalled();
});
it('shares one wishlist fetch across cards and displays existing saved state', async () => {
  useUserStore.setState({
    user: {
      id: 'customer',
      email: 'customer@example.com',
      role: 'CUSTOMER',
      emailVerifiedAt: null,
    },
  });
  jest.mocked(api.listWishlist).mockResolvedValue([product]);
  setup(
    <>
      <StorefrontProductCard product={product} />
      <StorefrontProductCard product={{ ...product, id: 'second', name: 'Second product' }} />
    </>,
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Remove White Pearl Set from wishlist' }),
    ).toHaveAttribute('aria-pressed', 'true'),
  );
  expect(api.listWishlist).toHaveBeenCalledTimes(1);
});
it('preserves the wishlist removal action in the shared shopping card', async () => {
  setup(<WishlistGrid items={[product]} />);
  expect(
    screen.getByRole('button', { name: 'Remove White Pearl Set from wishlist' }),
  ).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Remove White Pearl Set from wishlist' }));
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
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  expect(screen.getByRole('button', { name: /to cart/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /to cart/ }));
  expect(api.upsertCartItem).toHaveBeenCalledTimes(1);
  await act(async () => complete({} as never));
});
