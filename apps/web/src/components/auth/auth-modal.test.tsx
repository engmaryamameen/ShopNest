import { fireEvent, render, screen, act } from '@testing-library/react';
import { AuthModal, AuthPageTracker, useAuthModal } from './auth-modal';

const mockBack = jest.fn();
let mockPathname = '/login';
let mockSearchParams = new URLSearchParams();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ back: mockBack }),
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));
jest.mock('./auth-modal.module.css', () => ({}));
jest.mock('./auth-layout', () => ({
  AuthLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

function AccountForm() {
  return (
    <>
      <h1>Account</h1>
      <output>{useAuthModal()?.returnTo}</output>
      <input aria-label="Email" />
    </>
  );
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
  window.matchMedia = jest.fn().mockReturnValue({ matches: true });
});
beforeEach(() => {
  jest.useFakeTimers();
  mockBack.mockClear();
  mockPathname = '/login';
  mockSearchParams = new URLSearchParams();
  sessionStorage.clear();
});
afterEach(() => jest.useRealTimers());

it('remembers filter changes on the same page before an imperative sign-in redirect', () => {
  mockPathname = '/shop';
  window.history.replaceState(null, '', '/shop?category=electronics');
  mockSearchParams = new URLSearchParams(window.location.search);
  const view = render(<AuthPageTracker />);
  expect(sessionStorage.getItem('shopnest.auth.previous-page')).toBe('/shop?category=electronics');
  window.history.replaceState(null, '', '/shop?category=beauty&brand=Belei');
  mockSearchParams = new URLSearchParams(window.location.search);
  view.rerender(<AuthPageTracker />);
  expect(sessionStorage.getItem('shopnest.auth.previous-page')).toBe(
    '/shop?category=beauty&brand=Belei',
  );
  mockPathname = '/login';
  view.rerender(<AuthPageTracker />);
  expect(sessionStorage.getItem('shopnest.auth.previous-page')).toBe(
    '/shop?category=beauty&brand=Belei',
  );
  window.history.replaceState(null, '', '/');
});

it.each(['/', '/shop?category=beauty&sort=price-asc', '/products/headphones'])(
  'closes before restoring the cached originating page %s through history',
  (origin) => {
    sessionStorage.setItem('shopnest.auth.previous-page', origin);
    render(
      <AuthModal>
        <AccountForm />
      </AuthModal>,
    );
    expect(screen.getByRole('status')).toHaveTextContent(origin);
    fireEvent.click(screen.getByRole('button', { name: 'Close sign in' }));
    act(() => jest.runOnlyPendingTimers());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe('');
    expect(mockBack).toHaveBeenCalledTimes(1);
  },
);

it('retains the origin while switching forms and ignores cancel events from nested controls', () => {
  const showModal = jest.spyOn(HTMLDialogElement.prototype, 'showModal');
  sessionStorage.setItem('shopnest.auth.previous-page', '/');
  const view = render(
    <AuthModal>
      <AccountForm />
    </AuthModal>,
  );
  const initialOpenCount = showModal.mock.calls.length;
  mockPathname = '/register';
  view.rerender(
    <AuthModal>
      <AccountForm />
    </AuthModal>,
  );
  expect(showModal).toHaveBeenCalledTimes(initialOpenCount);
  expect(screen.getByRole('heading', { name: 'Account' })).toHaveFocus();
  fireEvent(screen.getByLabelText('Email'), new Event('cancel', { bubbles: true }));
  act(() => jest.runOnlyPendingTimers());
  expect(mockBack).not.toHaveBeenCalled();
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  act(() => jest.runOnlyPendingTimers());
  expect(mockBack).toHaveBeenCalledTimes(1);
  showModal.mockRestore();
});

it('unlocks the page and restores the initiating control without scrolling on unmount', () => {
  const previousGutter = document.documentElement.style.scrollbarGutter;
  const opener = document.createElement('button');
  document.body.append(opener);
  opener.focus();
  const focus = jest.spyOn(opener, 'focus');
  const view = render(
    <AuthModal>
      <AccountForm />
    </AuthModal>,
  );
  expect(document.documentElement.style.overflow).toBe('hidden');
  expect(document.documentElement.style.scrollbarGutter).toBe(previousGutter);
  view.unmount();
  expect(document.documentElement.style.overflow).toBe('');
  expect(document.documentElement.style.scrollbarGutter).toBe(previousGutter);
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  expect(opener).toHaveFocus();
  opener.remove();
});
