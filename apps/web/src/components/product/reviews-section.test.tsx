import { fireEvent, render, screen } from '@testing-library/react';
import { ReviewsSection } from './reviews-section';
import { api, ApiError } from '@/lib/api';
import { useCart } from '@/lib/use-cart';
import { useCartOfferActions } from '@/lib/use-cart-offer-actions';

jest.mock('next/headers', () => ({ cookies: async () => ({ toString: (): string => '' }) }));
jest.mock('next/navigation', () => ({ usePathname: () => '/products/item' }));
jest.mock('./review-purchase-banner.module.css', () => ({ root: 'root', banner: 'banner', message: 'message', actions: 'actions', action: 'action' }));
jest.mock('./write-review-form', () => ({ WriteReviewForm: ({ orderItemId }: { orderItemId: string }) => <div>Review form for {orderItemId}</div> }));
jest.mock('@/lib/use-cart', () => ({ useCart: jest.fn() }));
jest.mock('@/lib/use-cart-offer-actions', () => ({ useCartOfferActions: jest.fn() }));
jest.mock('@/store/user.store', () => ({ useUserStore: (selector: (state: object) => unknown) => selector({ user: { id: 'buyer' } }) }));
jest.mock('@/lib/api', () => ({
  ApiError: class ApiError extends Error { constructor(public status: number) { super(); } },
  api: { listReviews: jest.fn(), reviewEligibility: jest.fn() },
}));
const product = { id: 'product', name: 'Item', slug: 'item', imageUrl: null, offers: [{ id: 'offer', priceCents: 390, stockQuantity: 5, compareAtPriceCents: null, condition: 'NEW' as const, vendor: { id: 'seller', name: 'Seller', slug: 'seller' } }], variants: [] };
const addToCart = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(api.listReviews).mockResolvedValue({ items: [], total: 0, page: 1, limit: 20 });
  jest.mocked(useCart).mockReturnValue({ data: { userId: 'buyer', items: [] }, isError: false } as unknown as ReturnType<typeof useCart>);
  jest.mocked(useCartOfferActions).mockReturnValue({ cartLoading: false, cartPending: false, cartQuantity: 0, maxQuantity: 5, addToCart, setCartQuantity: jest.fn(), removeFromCart: jest.fn() });
});
const renderSection = async () => render(await ReviewsSection({ slug: 'item', product, average: 0 }));

test('invites a signed-out visitor to sign in and shows an unrated empty state', async () => {
  jest.mocked(api.reviewEligibility).mockRejectedValue(new ApiError(401, 'Unauthenticated'));
  await renderSection();
  expect(screen.getByText('Sign in to review or purchase')).toBeInTheDocument();
  expect(screen.getByText('Check your purchase history by signing in. You can also buy this product as a guest.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', expect.stringContaining('/login?'));
  expect(screen.getByText('☆☆☆☆☆')).toBeInTheDocument();
  expect(screen.getByText('No reviews yet')).toBeInTheDocument();
});
test('lets an eligible signed-in buyer add the real offer', async () => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'not_purchased', eligible: false, orderItemId: null });
  await renderSection();
  expect(screen.getByText('Verified buyer reviews only')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Add to Cart · $3.90' }));
  expect(addToCart).toHaveBeenCalledTimes(1);
});

test('offers purchase options while the cart is being checked', async () => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'not_purchased', eligible: false, orderItemId: null });
  jest.mocked(useCartOfferActions).mockReturnValue({ cartLoading: true, cartPending: false, cartQuantity: 0, maxQuantity: 5, addToCart, setCartQuantity: jest.fn(), removeFromCart: jest.fn() });
  await renderSection();
  expect(screen.getByRole('link', { name: 'View purchase options' })).toHaveAttribute('href', '#purchase-options');
  expect(screen.queryByText(/Checking your cart|Loading…/)).not.toBeInTheDocument();
});

test('asks for variant selection before adding a product with options', async () => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'not_purchased', eligible: false, orderItemId: null });
  render(await ReviewsSection({ slug: 'item', product: { ...product, variants: [{ id: 'v1', sku: null, label: 'Blue' }] }, average: 0 }));
  expect(screen.getByRole('link', { name: 'Choose options' })).toHaveAttribute('href', '#purchase-options');
  expect(addToCart).not.toHaveBeenCalled();
});

test('shows checkout for a different cart variant of the same product', async () => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'not_purchased', eligible: false, orderItemId: null });
  jest.mocked(useCart).mockReturnValue({ data: { userId: 'buyer', items: [{ product: { id: 'product' }, priceCents: 450 }] }, isError: false } as unknown as ReturnType<typeof useCart>);
  await renderSection();
  expect(screen.getByText('This item is in your cart')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Review cart' })).toBeInTheDocument();
});

test('links to the actual order while delivery is pending', async () => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'awaiting_delivery', eligible: false, orderItemId: null, orderId: 'order-1', fulfillmentStatus: 'SHIPPED' });
  await renderSection();
  expect(screen.getByText('Your order is on the way')).toBeInTheDocument();
  expect(screen.getByText('Reviews unlock automatically as soon as your order is delivered or collected.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Track Order' })).toHaveAttribute('href', '/orders/order-1');
});

test.each([['PENDING', 'Your order is in progress'], ['READY_FOR_PICKUP', 'Your order is ready for pickup']] as const)('describes %s accurately', async (fulfillmentStatus, headline) => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'awaiting_delivery', eligible: false, orderItemId: null, orderId: 'order-1', fulfillmentStatus });
  await renderSection();
  expect(screen.getByText(headline)).toBeInTheDocument();
});

test('opens the real review form for a delivered unreviewed purchase', async () => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'eligible', eligible: true, orderItemId: 'line-1' });
  await renderSection();
  expect(screen.getByText('How was your purchase?')).toBeInTheDocument();
  expect(screen.getByText('Your order has arrived! Share your honest experience to help other shoppers.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Write a Review' }));
  expect(screen.getByText('Review form for line-1')).toBeInTheDocument();
});

test.each(['PUBLISHED', 'HIDDEN'] as const)('locks an already submitted %s review without misrepresenting moderation', async (reviewStatus) => {
  jest.mocked(api.reviewEligibility).mockResolvedValue({ status: 'reviewed', eligible: false, orderItemId: null, reviewStatus });
  await renderSection();
  expect(screen.getByText('Thanks for sharing your honest review')).toBeInTheDocument();
  expect(screen.getByText('Verified Review · Final')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Write a Review' })).not.toBeInTheDocument();
  if (reviewStatus === 'HIDDEN') expect(screen.queryByText(/has been published/)).not.toBeInTheDocument();
});

test('keeps the product page usable when eligibility or reviews fail', async () => {
  jest.mocked(api.reviewEligibility).mockRejectedValue(new ApiError(500, 'error'));
  jest.mocked(api.listReviews).mockRejectedValue(new ApiError(500, 'error'));
  await renderSection();
  expect(screen.getByText('Review status unavailable')).toBeInTheDocument();
  expect(screen.getByText('Reviews are temporarily unavailable')).toBeInTheDocument();
  expect(screen.queryByText('No reviews yet')).not.toBeInTheDocument();
});
