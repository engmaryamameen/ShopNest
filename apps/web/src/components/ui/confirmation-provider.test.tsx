import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ConfirmationProvider, useConfirmation } from './confirmation-provider';
import { ToastProvider, useToast } from './toast';
import { UserStatusToggle } from '../admin/user-status-toggle';
import { CancelOrderButton } from '../shop/cancel-order-button';
import { api } from '@/lib/api';

jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock('@/lib/api', () => ({
  ApiError: class extends Error {},
  api: {
    adminUpdateUserStatus: jest.fn().mockResolvedValue({}),
    cancelOrder: jest.fn().mockResolvedValue({}),
  },
}));
beforeAll(() => {
  window.matchMedia = jest.fn().mockReturnValue({
    matches: true,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
beforeEach(() => jest.clearAllMocks());
function Example({ decide }: { decide: (accepted: boolean) => void }) {
  const ask = useConfirmation();
  return (
    <button
      onClick={async () =>
        decide(
          await ask({
            title: 'Archive product?',
            description: 'The product will be hidden. Order history is kept.',
            subject: 'White Pearl Set',
            confirmLabel: 'Archive product',
            tone: 'danger',
          }),
        )
      }
    >
      Open confirmation
    </button>
  );
}
function setup(decide = jest.fn()) {
  return {
    decide,
    ...render(
      <ConfirmationProvider>
        <Example decide={decide} />
      </ConfirmationProvider>,
    ),
  };
}
it('uses an accessible modal with a clear subject and focuses Cancel before a destructive action', async () => {
  const { decide } = setup();
  fireEvent.click(screen.getByRole('button', { name: 'Open confirmation' }));
  const modal = screen.getByRole('dialog', { name: 'Archive product?' });
  expect(modal).toHaveAccessibleDescription('The product will be hidden. Order history is kept.');
  expect(screen.getByText('White Pearl Set')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  expect(decide).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Archive product' }));
  await waitFor(() => expect(decide).toHaveBeenCalledWith(true));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
it('returns false on Cancel and restores the initiating control', async () => {
  const { decide } = setup();
  const opener = screen.getByRole('button', { name: 'Open confirmation' });
  opener.focus();
  fireEvent.click(opener);
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(decide).toHaveBeenCalledWith(false));
  expect(opener).toHaveFocus();
  expect(document.documentElement.style.overflow).toBe('');
});
it.each(['cancel', 'backdrop'])('dismisses safely using %s', async (method) => {
  const { decide } = setup();
  fireEvent.click(screen.getByRole('button', { name: 'Open confirmation' }));
  const modal = screen.getByRole('dialog');
  if (method === 'cancel') fireEvent(modal, new Event('cancel', { cancelable: true }));
  else fireEvent.click(modal);
  await waitFor(() => expect(decide).toHaveBeenCalledWith(false));
});
it('ignores cancel events from a nested control and resolves outstanding requests on unmount', async () => {
  const { decide, unmount } = setup();
  fireEvent.click(screen.getByRole('button', { name: 'Open confirmation' }));
  fireEvent(screen.getByRole('button', { name: 'Cancel' }), new Event('cancel', { bubbles: true }));
  expect(decide).not.toHaveBeenCalled();
  unmount();
  await waitFor(() => expect(decide).toHaveBeenCalledWith(false));
});
it('never replaces an unanswered confirmation with another action', async () => {
  const first = jest.fn(),
    second = jest.fn();
  render(
    <ConfirmationProvider>
      <Example decide={first} />
      <Example decide={second} />
    </ConfirmationProvider>,
  );
  const openers = screen.getAllByRole('button', { name: 'Open confirmation' });
  fireEvent.click(openers[0]);
  fireEvent.click(openers[1]);
  await waitFor(() => expect(second).toHaveBeenCalledWith(false));
  expect(first).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(first).toHaveBeenCalledWith(false));
});
it('does not update an account until the modal is explicitly confirmed', async () => {
  render(
    <ToastProvider>
      <ConfirmationProvider>
        <UserStatusToggle userId="customer" status="ACTIVE" isSelf={false} />
      </ConfirmationProvider>
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
  expect(api.adminUpdateUserStatus).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(api.adminUpdateUserStatus).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
  fireEvent.click(screen.getByRole('button', { name: 'Suspend account' }));
  await waitFor(() =>
    expect(api.adminUpdateUserStatus).toHaveBeenCalledWith('customer', { status: 'SUSPENDED' }),
  );
});
it('preserves order cancellation arguments and leaves the order unchanged on Keep order', async () => {
  render(
    <ToastProvider>
      <ConfirmationProvider>
        <CancelOrderButton orderId="order-123" />
      </ConfirmationProvider>
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Cancel Order' }));
  fireEvent.click(screen.getByRole('button', { name: 'Keep order' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(api.cancelOrder).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel Order' }));
  fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
  await waitFor(() => expect(api.cancelOrder).toHaveBeenCalledWith('order-123'));
});
it('routes imperative error feedback through the existing toast provider', async () => {
  function Notify() {
    const notify = useToast();
    return (
      <button onClick={() => notify({ message: 'Could not update stock.' })}>Test feedback</button>
    );
  }
  render(
    <ToastProvider>
      <Notify />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Test feedback' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not update stock.');
});
