import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FulfillmentAvailability } from './fulfillment-availability';
import { api } from '@/lib/api';

jest.mock('@/lib/api', () => ({ api: { getCartFulfillment: jest.fn() } }));
jest.mock('@/components/product/use-preview-dialog', () => ({ usePreviewDialog: () => (node: HTMLDialogElement | null) => node?.setAttribute('open', '') }));
function show() { return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><FulfillmentAvailability cartVersion="v1" /></QueryClientProvider>); }
beforeEach(() => jest.clearAllMocks());
it('shows seller-specific delivery and eligible pickup results from the cart quote', async () => {
  jest.mocked(api.getCartFulfillment).mockResolvedValue([{ vendorId: 'v1', vendorName: 'Store', unavailableOfferIds: [], delivery: { feeCents: 250 }, pickupLocations: [{ id: 'p1', name: 'Market', address: 'Main Street', openingHours: '9–5', latitude: 31.52, longitude: 74.35, distanceKm: null }] }]);
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Find pickup nearby' }));
  expect(await screen.findByRole('dialog', { name: 'Choose a pickup location' })).toBeInTheDocument();
  expect(screen.getByText('Main Street')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Use this pickup location' }));
  expect(screen.getByRole('button', { name: /Store pickup/ })).toHaveTextContent('Market');
  expect(screen.getByRole('button', { name: /Store pickup/ })).toHaveTextContent('10:00');
  expect(screen.getByRole('button', { name: /Store pickup/ })).toHaveTextContent('Pickup location');
  expect(screen.getByRole('button', { name: /Store pickup/ })).toHaveTextContent('Pickup time');
  expect(screen.queryByRole('dialog', { name: 'Choose a pickup location' })).not.toBeInTheDocument();
  expect(api.getCartFulfillment).toHaveBeenCalledWith({});
});
it('provides a retry when availability cannot be loaded', async () => {
  jest.mocked(api.getCartFulfillment).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([]);
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Find pickup nearby' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(api.getCartFulfillment).toHaveBeenCalledTimes(2));
});
it('reuses the only saved delivery address instead of opening the address dialog', () => {
  const requestAddress = jest.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><FulfillmentAvailability cartVersion="v1" hasDeliveryAddress deliveryAddressCount={1} selectedDeliveryAddress="1 Main Street" onRequestDeliveryAddress={requestAddress} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Find pickup nearby' }));
  fireEvent.click(screen.getByRole('button', { name: 'Change delivery address' }));
  expect(requestAddress).not.toHaveBeenCalled();
  expect(screen.getByText('1 Main Street')).toBeInTheDocument();
});
it('opens the address chooser when more than one saved delivery address is available', () => {
  const requestAddress = jest.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><FulfillmentAvailability cartVersion="v1" hasDeliveryAddress deliveryAddressCount={2} selectedDeliveryAddress="1 Main Street" onRequestDeliveryAddress={requestAddress} /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Find pickup nearby' }));
  fireEvent.click(screen.getByRole('button', { name: 'Change delivery address' }));
  expect(requestAddress).toHaveBeenCalledTimes(1);
});
