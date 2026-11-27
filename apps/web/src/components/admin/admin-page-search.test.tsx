import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AdminPageSearch } from './admin-page-search';
import { api } from '@/lib/api';
import type { AdminSearchResult } from '@/lib/api-types';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/lib/api', () => ({ api: { adminSearch: jest.fn() } }));
const category: AdminSearchResult = {
  id: 'category-1',
  kind: 'category',
  title: 'Laptops',
  description: 'Electronics / Computers',
  href: '/admin/categories?category=category-1',
};
beforeAll(() => {
  HTMLElement.prototype.scrollIntoView = jest.fn();
});
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(api.adminSearch).mockResolvedValue([]);
});
afterEach(() => jest.useRealTimers());
async function settle() {
  await act(async () => {
    jest.advanceTimersByTime(250);
  });
}

it('searches real records after typing and supports keyboard navigation to the selected category', async () => {
  jest.mocked(api.adminSearch).mockResolvedValue([category]);
  render(<AdminPageSearch isSuperAdmin={false} demoEnabled={false} />);
  const input = screen.getByRole('combobox', { name: 'Search admin' });
  fireEvent.change(input, { target: { value: 'laptop' } });
  expect(api.adminSearch).not.toHaveBeenCalled();
  await settle();
  expect(api.adminSearch).toHaveBeenCalledWith('laptop');
  expect(screen.getByRole('option', { name: /Laptops/ })).toHaveTextContent(
    'Electronics / Computers',
  );
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(mockPush).toHaveBeenCalledWith(category.href);
  expect(input).toHaveValue('');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('ignores late responses for an older query', async () => {
  let finish: (items: AdminSearchResult[]) => void = () => {};
  jest
    .mocked(api.adminSearch)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce([{ ...category, id: 'new', title: 'Phones' }]);
  render(<AdminPageSearch isSuperAdmin={false} demoEnabled={false} />);
  const input = screen.getByRole('combobox', { name: 'Search admin' });
  fireEvent.change(input, { target: { value: 'laptops' } });
  await settle();
  fireEvent.change(input, { target: { value: 'phones' } });
  await settle();
  expect(screen.getByRole('option', { name: /Phones/ })).toBeInTheDocument();
  await act(async () => finish([category]));
  expect(screen.queryByRole('option', { name: /Laptops/ })).not.toBeInTheDocument();
});

it('keeps restricted pages out of normal admin results and preserves the global shortcut', async () => {
  render(<AdminPageSearch isSuperAdmin={false} demoEnabled={false} />);
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
  const input = screen.getByRole('combobox', { name: 'Search admin' });
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: 'admin' } });
  await settle();
  expect(screen.queryByRole('option', { name: /Admin accounts/ })).not.toBeInTheDocument();
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(input).toHaveValue('');
});

it('retains page navigation when record search fails and allows retrying', async () => {
  jest
    .mocked(api.adminSearch)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockResolvedValueOnce([category]);
  render(<AdminPageSearch isSuperAdmin={true} demoEnabled={false} />);
  fireEvent.change(screen.getByRole('combobox', { name: 'Search admin' }), {
    target: { value: 'products' },
  });
  await settle();
  expect(screen.getByRole('option', { name: /Products Admin page/ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await settle();
  expect(screen.getByRole('option', { name: /Laptops/ })).toBeInTheDocument();
});
