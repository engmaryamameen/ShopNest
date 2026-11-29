import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchBar } from './search-bar';
import { api } from '@/lib/api';

const categories = [
  { id: 'electronics', name: 'Electronics', slug: 'electronics', parentId: null },
  { id: 'phones', name: 'Phones', slug: 'phones', parentId: 'electronics' },
  { id: 'fashion', name: 'Fashion', slug: 'fashion', parentId: null },
];

it('keeps focus inside the search while choosing a category and restores the typing field', async () => {
  const user = userEvent.setup();
  render(<SearchBar categories={categories} />);
  const input = screen.getByRole('searchbox');
  await user.type(input, 'headphones');
  await user.click(screen.getByRole('button', { name: 'All' }));
  const categorySearch = await screen.findByPlaceholderText('Search categories');
  expect(categorySearch).toHaveFocus();
  expect(screen.getByRole('search')).toContainElement(document.activeElement as HTMLElement);

  await user.click(screen.getByRole('button', { name: 'Electronics' }));
  expect(input).toHaveFocus();
  expect(screen.getByRole('search')).toHaveFormValues({ q: 'headphones', category: 'electronics' });
  expect(screen.getByRole('button', { name: 'Electronics' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});

it('restores typing focus after keyboard selection of a nested category', async () => {
  const user = userEvent.setup();
  render(<SearchBar categories={categories} />);
  await user.click(screen.getByRole('button', { name: 'All' }));
  await user.type(await screen.findByPlaceholderText('Search categories'), 'Phones');
  await user.keyboard('{ArrowDown}{Enter}');
  expect(screen.getByRole('searchbox')).toHaveFocus();
  expect(screen.getByRole('search')).toHaveFormValues({ category: 'phones' });
  expect(screen.getByRole('button', { name: 'Phones' })).toHaveAttribute('aria-expanded', 'false');
});

it('does not steal focus back when the user dismisses the dropdown by clicking elsewhere', async () => {
  const user = userEvent.setup();
  render(
    <>
      <SearchBar categories={categories} />
      <button>Outside</button>
    </>,
  );
  const trigger = screen.getByRole('button', { name: 'All' });
  await user.click(trigger);
  await screen.findByPlaceholderText('Search categories');
  const outside = screen.getByRole('button', { name: 'Outside' });
  await user.click(outside);
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
  expect(outside).toHaveFocus();
});

it('shows live product results linking to the full product page', async () => {
  const user = userEvent.setup();
  const discover = jest.spyOn(api, 'discoverProducts').mockResolvedValue({ items: [{ id: 'fan-1', slug: 'air-circulator', name: 'AmazonBasics Air Circulator', imageUrl: null, priceCents: 800, brand: { id: 'amazon', name: 'AmazonBasics', slug: 'amazonbasics' } }], total: 1, nextCursor: null } as Awaited<ReturnType<typeof api.discoverProducts>>);
  try {
    render(<SearchBar categories={categories} />);
    await user.type(screen.getByRole('searchbox'), 'air');
    const result = await screen.findByRole('link', { name: /AmazonBasics Air Circulator/ });
    expect(result).toHaveAttribute('href', '/products/air-circulator');
    expect(discover).toHaveBeenCalledWith({ q: 'air', limit: 6, inStock: 'false', sort: 'relevance' });
  } finally {
    discover.mockRestore();
  }
});

it('opens the search panel as soon as a partial query reaches two characters', async () => {
  const user = userEvent.setup();
  const discover = jest.spyOn(api, 'discoverProducts').mockImplementation(() => new Promise(() => {}));
  try {
    render(<SearchBar categories={categories} />);
    await user.type(screen.getByRole('searchbox'), 'hea');
    expect(screen.getByText('Search results')).toBeVisible();
    expect(screen.getByText('Searching…')).toBeVisible();
  } finally {
    discover.mockRestore();
  }
});

it('clears a typed search without submitting the form', async () => {
  const user = userEvent.setup();
  const discover = jest.spyOn(api, 'discoverProducts').mockImplementation(() => new Promise(() => {}));
  try {
    render(<SearchBar categories={categories} />);
    const input = screen.getByRole('searchbox');
    await user.type(input, 'head');
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  } finally {
    discover.mockRestore();
  }
});

it('offers a clear action when a search has no matching products', async () => {
  const user = userEvent.setup();
  const discover = jest.spyOn(api, 'discoverProducts').mockResolvedValue({ items: [], total: 0, nextCursor: null } as Awaited<ReturnType<typeof api.discoverProducts>>);
  try {
    render(<SearchBar categories={categories} />);
    await user.type(screen.getByRole('searchbox'), 'heade');
    expect(await screen.findByText('No matches for “heade”')).toBeVisible();
    expect(screen.getByRole('button', { name: 'View all results' })).toBeVisible();
    await user.click(screen.getAllByRole('button', { name: 'Clear search' }).at(-1)!);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  } finally {
    discover.mockRestore();
  }
});
