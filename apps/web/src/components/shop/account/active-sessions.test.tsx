import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ActiveSessions } from './active-sessions';
import { api } from '@/lib/api';

jest.mock('next/navigation', () => ({ useRouter: () => ({ replace: jest.fn(), refresh: jest.fn() }) }));
jest.mock('@/store/user.store', () => ({ useUserStore: (selector: (state: { setUser: () => void }) => unknown) => selector({ setUser: jest.fn() }) }));
jest.mock('@/components/product/use-preview-dialog', () => ({ usePreviewDialog: () => { const React = require('react'); const ref = React.useRef(null); React.useLayoutEffect(() => { ref.current?.setAttribute('open', ''); }, []); return ref; } }));
jest.mock('@/lib/api', () => ({ api: { listSessions: jest.fn(), revokeSession: jest.fn() } }));

const sessions = [
  { id: 'a', label: 'Chrome on Linux', isCurrent: true, lastSeenAt: '2026-12-01T12:00:00Z', ipAddress: null },
  { id: 'b', label: 'Chrome on Linux', isCurrent: false, lastSeenAt: '2026-12-01T11:00:00Z', ipAddress: null },
];
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ActiveSessions /></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: /Manage sessions/ }));
}
beforeEach(() => { jest.clearAllMocks(); jest.mocked(api.listSessions).mockResolvedValue(sessions as Awaited<ReturnType<typeof api.listSessions>>); });

test('keeps identical devices separate and confirms sign out in the same dialog', async () => {
  jest.mocked(api.revokeSession).mockResolvedValue(undefined);
  setup();
  const dialog = await screen.findByRole('dialog', { name: 'Active sessions' });
  expect(within(dialog).getAllByText('Chrome on Linux')).toHaveLength(2);
  const rows = within(dialog).getAllByRole('listitem');
  expect(within(rows[0]).getByText('This device')).toBeInTheDocument();
  fireEvent.click(within(rows[1]).getByRole('button', { name: 'Sign out' }));
  expect(within(dialog).getByText('This device will be signed out.')).toBeInTheDocument();
  expect(api.revokeSession).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm sign out' }));
  await waitFor(() => expect(api.revokeSession).toHaveBeenCalledWith('b'));
});

test('keeps a session visible when sign out fails', async () => {
  jest.mocked(api.revokeSession).mockRejectedValue(new Error('offline'));
  setup();
  const dialog = await screen.findByRole('dialog', { name: 'Active sessions' });
  const rows = await within(dialog).findAllByRole('listitem');
  fireEvent.click(within(rows[0]).getByRole('button', { name: 'Sign out' }));
  expect(within(dialog).getByText('This will sign you out on this device.')).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm sign out' }));
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Could not sign out this device');
  expect(within(dialog).getAllByRole('listitem')).toHaveLength(2);
});
