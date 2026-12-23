import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { AddressBook } from './address-book';
import { api } from '@/lib/api';

const refresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
jest.mock('@/components/ui/toast', () => ({ useToast: () => jest.fn() }));
jest.mock('@/components/ui/confirmation-provider', () => ({ useConfirmation: () => jest.fn() }));
jest.mock('@/components/product/use-preview-dialog', () => ({ usePreviewDialog: () => { const React = require('react'); const ref = React.useRef(null); React.useLayoutEffect(() => { ref.current?.setAttribute('open', ''); }, []); return ref; } }));
jest.mock('@/lib/api', () => ({ api: { createAddress: jest.fn(), updateAddress: jest.fn() }, ApiError: class ApiError extends Error {} }));
beforeEach(() => { jest.clearAllMocks(); });

test('empty address state offers one action and saves from the modal', async () => {
  jest.mocked(api.createAddress).mockResolvedValue({} as Awaited<ReturnType<typeof api.createAddress>>);
  render(<AddressBook addresses={[]} />);
  expect(screen.getByText('No saved addresses')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Add address' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Add address' }));
  const dialog = screen.getByRole('dialog', { name: 'Add an address' });
  fireEvent.change(within(dialog).getByLabelText('Full name'), { target: { value: 'Test Person' } });
  fireEvent.change(within(dialog).getByLabelText('Street address'), { target: { value: '1 Test Street' } });
  fireEvent.change(within(dialog).getByLabelText('City'), { target: { value: 'Test City' } });
  fireEvent.change(within(dialog).getByLabelText('Postal code'), { target: { value: '12345' } });
  fireEvent.change(within(dialog).getByLabelText('Country'), { target: { value: 'Pakistan' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save address' }));
  await waitFor(() => expect(api.createAddress).toHaveBeenCalledWith(expect.objectContaining({ fullName: 'Test Person', line1: '1 Test Street' })));
  await waitFor(() => expect(refresh).toHaveBeenCalled());
});

test('keeps entered details in the dialog on a save error', async () => {
  jest.mocked(api.createAddress).mockRejectedValue(new Error('failed'));
  render(<AddressBook addresses={[]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Add address' }));
  const dialog = screen.getByRole('dialog');
  for (const [label, value] of [['Full name', 'Test Person'], ['Street address', '1 Test Street'], ['City', 'Test City'], ['Postal code', '12345'], ['Country', 'Pakistan']]) fireEvent.change(within(dialog).getByLabelText(label), { target: { value } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save address' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('couldn’t save');
  expect(within(dialog).getByLabelText('Full name')).toHaveValue('Test Person');
});
