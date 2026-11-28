import { fireEvent, render, screen } from '@testing-library/react';
import { CategoryBrowser } from './category-browser';

jest.mock('@/lib/category-icons', () => ({ CategoryIcon: () => null }));

test('shows active top-level categories and expands the list', () => {
  render(<CategoryBrowser categories={[
    { id: '1', name: 'Electronics', slug: 'electronics' },
    { id: '2', name: 'Phones', slug: 'phones', parentId: '1' },
    { id: '3', name: 'Hidden', slug: 'hidden', isActive: false },
  ]} />);

  expect(screen.getByRole('link', { name: 'Browse Electronics' })).toHaveAttribute('href', '/shop?category=electronics');
  expect(screen.queryByRole('link', { name: 'Browse Phones' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Browse Hidden' })).not.toBeInTheDocument();
  const button = screen.getByRole('button', { name: 'View all' });
  expect(button).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(button);
  expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(button);
  expect(button).toHaveAttribute('aria-expanded', 'false');
});
