import { StrictMode } from 'react';
import { act, render, screen } from '@testing-library/react';
import { usePreviewDialog } from './use-preview-dialog';
import { lockPageScroll } from '@/lib/page-scroll-lock';

function Dialog({ name }: { name: string }) {
  const dialog = usePreviewDialog();
  return <dialog ref={dialog} aria-label={name}><button>Content</button></dialog>;
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); };
});
afterEach(() => jest.restoreAllMocks());

it.each(['First', 'Second'])('retains the %s dialog’s lock when the other closes first', (remaining) => {
  const root = document.documentElement;
  const previousOverflow = root.style.overflow;
  const view = render(<><Dialog key="First" name="First" /><Dialog key="Second" name="Second" /></>);
  view.rerender(<><Dialog key={remaining} name={remaining} /></>);
  expect(root.style.overflow).toBe('hidden');
  view.unmount();
  expect(root.style.overflow).toBe(previousOverflow);
});

it('unlocks on native close while the component is still mounted', () => {
  const previousOverflow = document.documentElement.style.overflow;
  const view = render(<Dialog name="Native close" />);
  act(() => (screen.getByRole('dialog') as HTMLDialogElement).close());
  expect(document.documentElement.style.overflow).toBe(previousOverflow);
  view.unmount();
  expect(document.documentElement.style.overflow).toBe(previousOverflow);
});

it('ignores a delayed close event from the Strict Mode cleanup after reopening', () => {
  const view = render(<StrictMode><Dialog name="Reopened" /></StrictMode>);
  const dialog = screen.getByRole('dialog') as HTMLDialogElement;
  expect(dialog.open).toBe(true);
  act(() => dialog.dispatchEvent(new Event('close')));
  expect(document.documentElement.style.overflow).toBe('hidden');
  view.unmount();
});

it('compensates only for the missing scrollbar and preserves the previous page styles', () => {
  const root = document.documentElement;
  const previousPadding = root.style.paddingRight;
  const previousGutter = root.style.scrollbarGutter;
  root.style.paddingRight = '4px';
  jest.spyOn(root, 'getBoundingClientRect').mockImplementation(() => ({ width: root.style.overflow === 'hidden' ? 1000 : 985 } as DOMRect));
  const release = lockPageScroll(document);
  try {
    expect(root.style.paddingRight).toBe('19px');
    expect(root.style.scrollbarGutter).toBe(previousGutter);
  } finally { release(); }
  expect(root.style.paddingRight).toBe('4px');
  root.style.paddingRight = previousPadding;
});
