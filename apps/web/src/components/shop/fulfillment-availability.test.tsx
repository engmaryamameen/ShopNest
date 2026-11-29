import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FulfillmentAvailability } from './fulfillment-availability';
import { api } from '@/lib/api';

jest.mock('@/lib/api', () => ({ api: { getCartFulfillment: jest.fn() } }));
jest.mock('@/components/product/use-preview-dialog', () => ({ usePreviewDialog: () => (node: HTMLDialogElement | null) => node?.setAttribute('open', '') }));
function show() { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><FulfillmentAvailability cartVersion="v1" /></QueryClientProvider>); }
beforeEach(() => jest.clearAllMocks());
it('shows seller-specific delivery and eligible pickup results from the cart quote', async () => {
  jest.mocked(api.getCartFulfillment).mockResolvedValue([{ vendorId: 'v1', vendorName: 'Store', unavailableOfferIds: [], delivery: { feeCents: 250 }, pickupLocations: [{ id: 'p1', name: 'Market', address: 'Main Street', openingHours: '9–5', distanceKm: null }] }]);
  show();
  fireEvent.change(screen.getByLabelText('Postal code'), { target: { value: '12345' } });
  fireEvent.click(screen.getByRole('button', { name: 'Check availability' }));
  expect(await screen.findByRole('radio', { name: 'Delivery: $2.50' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Choose pickup location' }));
  expect(screen.getByRole('dialog', { name: 'Select a pickup location' })).toBeInTheDocument();
  expect(screen.getByText('Main Street')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Pick up here' }));
  expect(screen.getByText(/Pickup:/)).toHaveTextContent('Market');
  expect(screen.queryByRole('dialog', { name: 'Select a pickup location' })).not.toBeInTheDocument();
  expect(api.getCartFulfillment).toHaveBeenCalledWith({ postalCode: '12345' });
  expect(screen.getByText(/checked again/)).toBeInTheDocument();
});
it('provides a retry when availability cannot be loaded', async () => {
  jest.mocked(api.getCartFulfillment).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]);
  show();
  fireEvent.change(screen.getByLabelText('Postal code'), { target: { value: '12345' } });
  fireEvent.click(screen.getByRole('button', { name: 'Check availability' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(api.getCartFulfillment).toHaveBeenCalledTimes(2));
});
it('offers manual entry when location permission is denied', async () => {
  const original = navigator.geolocation;
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition: (_success: unknown, failure: (error: unknown) => void) => failure({ code: 1 }) } });
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Use my location' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a postal code instead');
  expect(screen.getByLabelText('Postal code')).toBeEnabled();
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: original });
});
