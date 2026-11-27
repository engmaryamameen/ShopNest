import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchBar } from './search-bar';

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
