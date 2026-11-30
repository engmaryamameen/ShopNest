import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CartView } from './cart-view';
import { api, ApiError } from '@/lib/api';
import { useCart, useApplyPromotion, useRemovePromotion, type Cart } from '@/lib/use-cart';
import { ToastProvider } from '@/components/ui/toast';

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/lib/api', () => ({ api: { checkout: jest.fn(), guestCheckout: jest.fn(), getCartFulfillment: jest.fn(), createAddress: jest.fn(), searchLocations: jest.fn() }, ApiError: class ApiError extends Error { constructor(public status: number, message: string) { super(message); } } }));
jest.mock('@/lib/use-cart', () => ({ CART_ITEMS_MUTATION_KEY: ['cart-items'], CART_QUERY_KEY: ['cart'], useCart: jest.fn(), useApplyPromotion: jest.fn(), useRemovePromotion: jest.fn() }));
jest.mock('@/components/product/use-preview-dialog', () => ({ usePreviewDialog: () => (node: HTMLDialogElement | null) => node?.setAttribute('open', '') }));
const cart = { userId: 'customer', items: [{ id: '1', vendorOfferId: 'offer-1', product: { name: 'Test product', slug: 'test-product', imageUrl: null }, vendor: { name: 'Example store' }, quantity: 2, priceCents: 500, lineTotalCents: 1000 }], pricing: { regularSubtotalCents: 1200, totalCents: 1000, directDiscountCents: 200, automaticDiscountCents: 0, couponDiscountCents: 0, taxCents: 0, shippingCents: 0 } } as unknown as Cart;
const apply = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  jest.mocked(useCart).mockReturnValue({ data: cart, isFetching: false } as ReturnType<typeof useCart>);
  jest.mocked(useApplyPromotion).mockReturnValue({ mutate: apply, isPending: false } as unknown as ReturnType<typeof useApplyPromotion>);
  jest.mocked(useRemovePromotion).mockReturnValue({ mutate: jest.fn(), isPending: false } as unknown as ReturnType<typeof useRemovePromotion>);
  jest.mocked(api.getCartFulfillment).mockResolvedValue([{ vendorId: 'v1', vendorName: 'Example store', unavailableOfferIds: [], delivery: { feeCents: 250 }, pickupLocations: [] }]);
  jest.mocked(api.createAddress).mockResolvedValue({ id: 'address-1', label: 'Home', fullName: 'Shopper', line1: 'Main Street', line2: null, city: 'Lahore', state: null, postalCode: '12345', country: 'Pakistan', phone: '+923001234567', isDefault: true, createdAt: '', updatedAt: '' });
  jest.mocked(api.searchLocations).mockResolvedValue([]);
  Object.defineProperty(crypto, 'randomUUID', { value: () => '00000000-0000-4000-8000-000000000001', configurable: true });
});
function show() { return render(<ToastProvider><QueryClientProvider client={new QueryClient()}><CartView initialCart={cart} /></QueryClientProvider></ToastProvider>); }
async function fillCheckout() {
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Shopper' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'shopper@example.test' } });
  fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '3001234567' } });
  fireEvent.click(screen.getByRole('button', { name: /(?:Add|Change) delivery address/ }));
  fireEvent.change(screen.getByLabelText('Street address'), { target: { value: 'Main Street' } });
  fireEvent.change(screen.getByLabelText('City'), { target: { value: 'Lahore' } });
  fireEvent.change(screen.getByLabelText('Postal code', { selector: 'input[autocomplete="postal-code"]' }), { target: { value: '12345' } });
  fireEvent.click(screen.getByRole('button', { name: /(?:Save and use|Use this) address/ }));
  await waitFor(() => expect(api.getCartFulfillment).toHaveBeenCalledWith({ postalCode: '12345' }));
  await screen.findByText('$2.50');
}
it('shows cash and Stripe as selectable payment methods', () => {
  show();
  expect(screen.getByText('Test product')).toBeInTheDocument();
  expect(screen.getByText('Sold by Example store')).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: /Cash/ })).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('radio', { name: /Credit or debit card/ })).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByRole('button', { name: 'Place order' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Review cart' })).toBeInTheDocument();
  expect(api.checkout).not.toHaveBeenCalled();
});
it('distinguishes a required phone number from an invalid entered number', () => {
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Phone number is required.');
  fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: '123' } });
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid number for Pakistan.');
});
it('prefills saved details as editable order fields', async () => {
  const initialContact = { name: 'Saved Name', email: 'saved@example.test', phone: '12345', address: 'Saved Street' };
  render(<QueryClientProvider client={new QueryClient()}><CartView initialCart={cart} initialContact={initialContact} initialPostalCode="12345" /></QueryClientProvider>);
  expect(screen.getByLabelText('Full name')).toHaveValue('Saved Name');
  expect(screen.getByLabelText('Email address')).toHaveValue('saved@example.test');
  expect(await screen.findByText('$2.50')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Different Recipient' } });
  expect(screen.getByLabelText('Full name')).toHaveValue('Different Recipient');
  expect(initialContact.name).toBe('Saved Name');
});
it('retains entered contact details on refresh and carries a guest draft into sign-in', async () => {
  const guestCart = { ...cart, userId: null };
  jest.mocked(useCart).mockReturnValue({ data: guestCart, isFetching: false } as ReturnType<typeof useCart>);
  const guest = render(<QueryClientProvider client={new QueryClient()}><CartView initialCart={guestCart} /></QueryClientProvider>);
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Guest Recipient' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'guest@example.test' } });
  await waitFor(() => expect(sessionStorage.getItem('shopnest-checkout-contact:guest')).toContain('Guest Recipient'));
  guest.unmount();
  jest.mocked(useCart).mockReturnValue({ data: cart, isFetching: false } as ReturnType<typeof useCart>);
  const signedIn = render(<QueryClientProvider client={new QueryClient()}><CartView initialCart={cart} initialContact={{ name: 'Saved', email: 'saved@example.test', phone: '' }} /></QueryClientProvider>);
  expect(await screen.findByDisplayValue('Guest Recipient')).toBeInTheDocument();
  expect(sessionStorage.getItem('shopnest-checkout-contact:guest')).toBeNull();
  signedIn.unmount();
  show();
  expect(await screen.findByDisplayValue('Guest Recipient')).toBeInTheDocument();
});
it('submits a discount code and only places an order on explicit action', async () => {
  jest.mocked(api.checkout).mockResolvedValue({ id: 'order-1' } as Awaited<ReturnType<typeof api.checkout>>);
  show();
  fireEvent.click(screen.getByText('Have a discount code?'));
  fireEvent.change(screen.getByRole('textbox', { name: 'Discount code' }), { target: { value: 'SAVE' } });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
  expect(apply).toHaveBeenCalledWith('SAVE', expect.any(Object));
  await fillCheckout();
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
  await waitFor(() => expect(api.checkout).toHaveBeenCalledWith({ idempotencyKey: '00000000-0000-4000-8000-000000000001', fulfillment: { postalCode: '12345', selections: [{ vendorId: 'v1', method: 'DELIVERY' }] }, expectedTotalCents: 1250, contact: { name: 'Shopper', email: 'shopper@example.test', phone: '+923001234567', address: 'Main Street, Lahore, 12345, Pakistan' }, paymentMethod: 'CASH' }));
});
it('uses the guest order endpoint for a guest cart', async () => {
  const guestCart = { ...cart, userId: null };
  jest.mocked(useCart).mockReturnValue({ data: guestCart, isFetching: false } as ReturnType<typeof useCart>);
  jest.mocked(api.guestCheckout).mockResolvedValue({ id: 'guest-order' } as Awaited<ReturnType<typeof api.guestCheckout>>);
  render(<QueryClientProvider client={new QueryClient()}><CartView initialCart={guestCart} /></QueryClientProvider>);
  await fillCheckout();
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
  await waitFor(() => expect(api.guestCheckout).toHaveBeenCalledWith(expect.objectContaining({ contact: expect.objectContaining({ email: 'shopper@example.test' }), expectedTotalCents: 1250, paymentMethod: 'CASH' })));
  expect(api.checkout).not.toHaveBeenCalled();
});
it('reuses the same idempotency key when retrying a failed order', async () => {
  jest.mocked(api.checkout).mockRejectedValueOnce(new Error('network')).mockRejectedValueOnce(new Error('network'));
  show();
  await fillCheckout();
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
  await screen.findByRole('alert');
  fireEvent.click(await screen.findByRole('button', { name: 'Check previous order' }));
  await waitFor(() => expect(api.checkout).toHaveBeenCalledTimes(2));
  expect(jest.mocked(api.checkout).mock.calls[0][0]).toEqual(jest.mocked(api.checkout).mock.calls[1][0]);
});
it('retains the checkout key across a remount after an uncertain response', async () => {
  jest.mocked(api.checkout).mockRejectedValue(new Error('network'));
  const view = show();
  await fillCheckout();
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
  await screen.findByRole('alert');
  view.unmount();
  Object.defineProperty(crypto, 'randomUUID', { value: () => '00000000-0000-4000-8000-000000000002', configurable: true });
  show();
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Changed after interruption' } });
  expect(screen.getByText(/changes made on this page will not be included/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Check previous order' }));
  await waitFor(() => expect(api.checkout).toHaveBeenCalledTimes(2));
  expect(jest.mocked(api.checkout).mock.calls[1][0]).toEqual(jest.mocked(api.checkout).mock.calls[0][0]);
});
it('can recover an order after the server has cleared the cart', async () => {
  sessionStorage.setItem('shopnest-checkout-key', '00000000-0000-4000-8000-000000000001');
  const body = { idempotencyKey: '00000000-0000-4000-8000-000000000001', fulfillment: { selections: [{ vendorId: 'v1', method: 'PICKUP', pickupLocationId: 'loc' }] }, contact: { name: 'A', email: 'a@example.test', phone: '1' }, expectedTotalCents: 1000 };
  sessionStorage.setItem('shopnest-checkout-request', JSON.stringify({ guest: false, body }));
  const emptyCart = { ...cart, items: [] };
  jest.mocked(useCart).mockReturnValue({ data: emptyCart, isFetching: false } as unknown as ReturnType<typeof useCart>);
  jest.mocked(api.checkout).mockResolvedValue({ id: 'order-1' } as Awaited<ReturnType<typeof api.checkout>>);
  render(<QueryClientProvider client={new QueryClient()}><CartView initialCart={emptyCart} /></QueryClientProvider>);
  fireEvent.click(await screen.findByRole('button', { name: 'Check previous order' }));
  await waitFor(() => expect(api.checkout).toHaveBeenCalledWith(body));
  await waitFor(() => expect(sessionStorage.getItem('shopnest-checkout-key')).toBeNull());
});

it('allows a fresh attempt after a confirmed payment decline', async () => {
  jest.mocked(api.checkout).mockRejectedValueOnce(new ApiError(402, 'Payment was declined')).mockResolvedValueOnce({ id: 'order-2' } as Awaited<ReturnType<typeof api.checkout>>);
  show();
  await fillCheckout();
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Payment was declined');
  expect(sessionStorage.getItem('shopnest-checkout-request')).toBeNull();
  Object.defineProperty(crypto, 'randomUUID', { value: () => '00000000-0000-4000-8000-000000000002', configurable: true });
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'New recipient' } });
  fireEvent.click(screen.getByRole('button', { name: 'Place order' }));
  await waitFor(() => expect(api.checkout).toHaveBeenCalledTimes(2));
  expect(jest.mocked(api.checkout).mock.calls[1][0]).toEqual(expect.objectContaining({ idempotencyKey: '00000000-0000-4000-8000-000000000002', contact: expect.objectContaining({ name: 'New recipient' }) }));
});
