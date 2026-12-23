import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { VendorFulfillmentSettings } from './vendor-fulfillment-settings';
import { api } from '@/lib/api';
import type { VendorFulfillmentSettings as Settings, VendorOfferResponse } from '@/lib/api-types';

jest.mock('@/lib/api', () => ({ api: { vendorSaveArea: jest.fn(), vendorFulfillment: jest.fn(), vendorSavePickup: jest.fn(), vendorSavePickupStock: jest.fn() }, ApiError: class ApiError extends Error {} }));
const initial: Settings = { deliveryAreas: [], pickupLocations: [{ id: 'location', name: 'Market', address: 'Main St', openingHours: '9–5', latitude: 1, longitude: 2, active: true, stock: [] }] };
const offers = [{ id: 'offer', vendorSku: 'SKU-1', product: { name: 'Mug' } }] as VendorOfferResponse[];
beforeEach(() => { jest.clearAllMocks(); jest.mocked(api.vendorFulfillment).mockResolvedValue(initial); });

it('saves a delivery area and refreshes the displayed settings', async () => {
  jest.mocked(api.vendorSaveArea).mockResolvedValue({});
  jest.mocked(api.vendorFulfillment).mockResolvedValue({ ...initial, deliveryAreas: [{ id: 'a', postalCode: '12345', feeCents: 250, active: true }] });
  render(<VendorFulfillmentSettings initialSettings={initial} offers={offers} />);
  fireEvent.change(screen.getByLabelText('Postal code'), { target: { value: '12345' } });
  fireEvent.change(screen.getByLabelText('Delivery fee (USD)'), { target: { value: '2.50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save area' }));
  await waitFor(() => expect(api.vendorSaveArea).toHaveBeenCalledWith({ postalCode: '12345', feeCents: 250, active: true }));
  expect(await screen.findByText('12345')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Delivery area saved.');
});

it('preserves entries and reports a failed save', async () => {
  jest.mocked(api.vendorSaveArea).mockRejectedValue(new Error('offline'));
  render(<VendorFulfillmentSettings initialSettings={initial} offers={offers} />);
  fireEvent.change(screen.getByLabelText('Postal code'), { target: { value: '12345' } });
  fireEvent.change(screen.getByLabelText('Delivery fee (USD)'), { target: { value: '2.50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save area' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to save or refresh');
  expect(screen.getByLabelText('Postal code')).toHaveValue('12345');
});

it('sends pickup stock for the selected seller offer and location', async () => {
  jest.mocked(api.vendorSavePickupStock).mockResolvedValue({});
  render(<VendorFulfillmentSettings initialSettings={initial} offers={offers} />);
  fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save stock' }));
  await waitFor(() => expect(api.vendorSavePickupStock).toHaveBeenCalledWith('location', { vendorOfferId: 'offer', quantity: 3 }));
});

it('edits a pickup location with its existing values', async () => {
  jest.mocked(api.vendorSavePickup).mockResolvedValue({});
  render(<VendorFulfillmentSettings initialSettings={initial} offers={offers} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
  expect(screen.getByLabelText('Name')).toHaveValue('Market');
  fireEvent.change(screen.getByLabelText('Opens'), { target: { value: '10:00' } });
  fireEvent.change(screen.getByLabelText('Closes'), { target: { value: '18:00' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save location' }));
  await waitFor(() => expect(api.vendorSavePickup).toHaveBeenCalledWith({ name: 'Market', address: 'Main St', openingHours: expect.stringContaining('10:00 AM - 6:00 PM'), latitude: 1, longitude: 2, active: true }, 'location'));
});
