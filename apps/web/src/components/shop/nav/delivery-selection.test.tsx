import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/lib/api';
import type { AddressResponse } from '@/lib/api-types';
import { DELIVERY_LOCATION_STORAGE_KEY, deliveryLocationStorageKey } from './delivery-location';
import { LocationDialog } from './location-dialog';
import { LocationDisplay } from './location-display';
import { useDeliveryLocation } from './use-delivery-location';

jest.mock('@/lib/api', () => ({ api: { listAddresses: jest.fn() } }));

const office: AddressResponse = {
  id: 'office-address',
  label: 'Office',
  fullName: 'Test Customer',
  line1: '10 Example Road',
  line2: null,
  city: 'Lahore',
  state: 'Punjab',
  postalCode: '54000',
  country: 'PK',
  phone: null,
  isDefault: true,
  createdAt: '',
  updatedAt: '',
};

function Header({ userId }: { userId?: string }) {
  const delivery = useDeliveryLocation(userId);
  return (
    <>
      <nav aria-label="Main">
        <LocationDisplay location={delivery.location} onOpen={delivery.openDialog} />
      </nav>
      <LocationDialog
        open={delivery.open}
        currentLocation={delivery.location}
        userId={userId}
        onClose={delivery.closeDialog}
        onSave={delivery.saveLocation}
      />
    </>
  );
}

function setup(userId?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const view = render(
    <QueryClientProvider client={client}>
      <Header userId={userId} />
    </QueryClientProvider>,
  );
  return {
    ...view,
    changeUser: (id?: string) =>
      view.rerender(
        <QueryClientProvider client={client}>
          <Header userId={id} />
        </QueryClientProvider>,
      ),
  };
}

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  jest.mocked(api.listAddresses).mockResolvedValue([office]);
});

it('loads saved addresses only when requested and updates the main header destination', async () => {
  const user = userEvent.setup();
  setup('alice');
  expect(api.listAddresses).not.toHaveBeenCalled();
  const opener = within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button');
  expect(opener).toHaveAccessibleName('Choose your location');
  await user.click(opener);
  await user.click(await screen.findByRole('button', { name: 'Deliver to Office' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(opener).toHaveFocus();
  expect(
    screen.getAllByRole('button', { name: 'Delivery location: Office. Change location' }),
  ).toHaveLength(1);
  expect(JSON.parse(localStorage.getItem(deliveryLocationStorageKey('alice'))!)).toMatchObject({
    source: 'saved',
    addressId: office.id,
    label: 'Office',
  });
  expect(localStorage.getItem(DELIVERY_LOCATION_STORAGE_KEY)).toBeNull();
});

it('does not carry a saved address into another account or guest session', async () => {
  const user = userEvent.setup();
  const view = setup('alice');
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button'));
  await user.click(await screen.findByRole('button', { name: 'Deliver to Office' }));
  view.changeUser('bob');
  expect(screen.getAllByRole('button', { name: 'Choose your location' })).toHaveLength(1);
  view.changeUser();
  expect(screen.getAllByRole('button', { name: 'Choose your location' })).toHaveLength(1);
  view.changeUser('alice');
  await waitFor(() =>
    expect(
      screen.getAllByRole('button', { name: 'Delivery location: Office. Change location' }),
    ).toHaveLength(1),
  );
});

it('offers sign-in to guests without requesting private addresses', async () => {
  const user = userEvent.setup();
  setup();
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button'));
  expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute(
    'href',
    '/login?returnTo=%2Fshop',
  );
  expect(api.listAddresses).not.toHaveBeenCalled();
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('allows retrying an address load without blocking manual location selection', async () => {
  jest.mocked(api.listAddresses).mockRejectedValueOnce(new Error('Unavailable'));
  const user = userEvent.setup();
  setup('alice');
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('button'));
  await user.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('button', { name: 'Deliver to Office' })).toBeEnabled();
  expect(screen.getByRole('textbox', { name: 'Address in Punjab, Pakistan' })).toBeEnabled();
});
