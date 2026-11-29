import { fireEvent, render, screen } from '@testing-library/react';
import { CategoryChips } from './category-chips';

jest.mock('@/lib/category-icons', () => ({ CategoryIcon: () => null }));
const categories = [
  { id: 'root', name: 'Electronics', slug: 'electronics', parentId: null },
  { id: 'phones', name: 'Phones', slug: 'phones', parentId: 'root' },
  { id: 'accessories', name: 'Accessories', slug: 'accessories', parentId: 'phones' },
  { id: 'cables', name: 'Cables', slug: 'cables', parentId: 'accessories' },
  { id: 'fashion', name: 'Fashion', slug: 'fashion', parentId: null },
  { id: 'shoes', name: 'Shoes', slug: 'shoes', parentId: 'fashion' },
];
it('preserves selected branches and shows their combined children', () => {
  const select = jest.fn();
  const { rerender } = render(<CategoryChips categories={categories} selected="phones" onSelect={select} />);
  fireEvent.click(screen.getByRole('button', { name: 'Fashion' }));
  expect(select).toHaveBeenLastCalledWith('phones,fashion');
  rerender(<CategoryChips categories={categories} selected="phones,fashion" onSelect={select} />);
  for (const name of ['Phones', 'Fashion']) expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Electronics' })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('button', { name: 'Shoes' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Accessories' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Shoes' }));
  expect(select).toHaveBeenLastCalledWith('phones,fashion,shoes');
  fireEvent.click(screen.getByRole('button', { name: 'Electronics' }));
  expect(select).toHaveBeenLastCalledWith('phones,fashion,electronics');
});
it('removes only the selected category when it is deselected', () => {
  const select = jest.fn();
  render(<CategoryChips categories={categories} selected="accessories" onSelect={select} />);
  expect(screen.getByRole('button', { name: 'Cables' })).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(screen.getByRole('button', { name: 'Accessories' }));
  expect(select).toHaveBeenCalledWith(null);
});
