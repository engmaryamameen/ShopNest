import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProductWishlistHeart } from './product-wishlist-heart';
import { api, ApiError } from '@/lib/api';

const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
jest.mock('@/lib/api', () => ({ api: { listWishlist: jest.fn(), addToWishlist: jest.fn(), removeFromWishlist: jest.fn() }, ApiError: class ApiError extends Error { constructor(public status: number, message: string) { super(message); } } }));

beforeEach(() => { jest.clearAllMocks(); });

test('shows a saved heart and removes it from the wishlist', async () => {
  jest.mocked(api.listWishlist).mockResolvedValue([{ id: 'p1' }] as Awaited<ReturnType<typeof api.listWishlist>>);
  jest.mocked(api.removeFromWishlist).mockResolvedValue(undefined as never);
  render(<ProductWishlistHeart productId="p1" slug="lamp" />);
  const heart = await screen.findByRole('button', { name: 'Remove from wishlist' });
  expect(heart).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(heart);
  await waitFor(() => expect(api.removeFromWishlist).toHaveBeenCalledWith('p1'));
  expect(await screen.findByRole('button', { name: 'Save to wishlist' })).toHaveAttribute('aria-pressed', 'false');
});

test('directs a guest to sign in and return to this product', async () => {
  jest.mocked(api.listWishlist).mockRejectedValue(new ApiError(401, 'Sign in'));
  jest.mocked(api.addToWishlist).mockRejectedValue(new ApiError(401, 'Sign in'));
  render(<ProductWishlistHeart productId="p1" slug="lamp" />);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save to wishlist' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Save to wishlist' }));
  await waitFor(() => expect(push).toHaveBeenCalledWith('/login?returnTo=%2Fproducts%2Flamp', { scroll: false }));
});

test('does not change an unknown saved state when loading the wishlist fails', async () => {
  jest.mocked(api.listWishlist).mockRejectedValue(new Error('offline'));
  render(<ProductWishlistHeart productId="p1" slug="lamp" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your wishlist');
  expect(screen.getByRole('button', { name: 'Save to wishlist' })).toBeDisabled();
});
