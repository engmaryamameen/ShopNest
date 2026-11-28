import { fireEvent, render, screen } from '@testing-library/react';
import { MobileCategoryTree } from './mobile-category-tree';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));

const categories = [
  { id: 'electronics', name: 'Electronics', slug: 'electronics', parentId: null },
  { id: 'computers', name: 'Computers', slug: 'computers', parentId: 'electronics' },
  { id: 'laptops', name: 'Laptops', slug: 'laptops', parentId: 'computers' },
  { id: 'chargers', name: 'Chargers', slug: 'chargers', parentId: 'electronics' },
  { id: 'fashion', name: 'Fashion', slug: 'fashion', parentId: null },
  { id: 'clothing', name: 'Clothing', slug: 'clothing', parentId: 'fashion' },
  { id: 'hidden', name: 'Hidden', slug: 'hidden', parentId: null, isActive: false },
];

it('replaces the options inside the drawer before navigating, and only leaves open products', () => {
  const choose = jest.fn();
  render(<MobileCategoryTree categories={categories} onChoose={choose} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open Electronics categories' }));
  expect(choose).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'Electronics' })).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Open Fashion categories' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'View all Electronics' })).toHaveAttribute(
    'href',
    '/shop?category=electronics',
  );
  expect(screen.getByRole('link', { name: 'Chargers' }).querySelector('svg')).toBeNull();
  expect(screen.queryByRole('link', { name: 'Laptops' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open Computers categories' }));
  expect(choose).not.toHaveBeenCalled();
  expect(screen.getByRole('heading', { name: 'Computers' })).toHaveFocus();
  expect(screen.queryByRole('link', { name: 'View all Computers' })).not.toBeInTheDocument();
  const laptop = screen.getByRole('link', { name: 'Laptops' });
  expect(laptop).toHaveAttribute('href', '/shop?category=laptops');
  expect(laptop.querySelector('svg')).toBeNull();
  fireEvent.click(laptop);
  expect(choose).toHaveBeenCalledTimes(1);
});

it('returns through the same hierarchy with Back without closing or changing the page', () => {
  const choose = jest.fn();
  const depth = jest.fn();
  render(<MobileCategoryTree categories={categories} onChoose={choose} onLevelChange={depth} />);
  expect(screen.queryByText('Hidden')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open Electronics categories' }));
  fireEvent.click(screen.getByRole('button', { name: 'Open Computers categories' }));
  fireEvent.click(screen.getByRole('button', { name: 'Back to Electronics' }));
  expect(screen.getByRole('heading', { name: 'Electronics' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Laptops' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Back to Main menu' }));
  expect(screen.getByRole('button', { name: 'Open Fashion categories' })).toBeInTheDocument();
  expect(choose).not.toHaveBeenCalled();
  expect(depth.mock.calls.map(([value]) => value)).toEqual([1, 2, 1, 0]);
});

it('keeps shopping and information links in their own expandable sections', () => {
  const choose = jest.fn();
  render(<MobileCategoryTree categories={categories} onChoose={choose} />);
  expect(screen.getByRole('link', { name: 'Brands' })).toHaveAttribute('href', '/brands');
  expect(screen.getByRole('link', { name: 'Specials' })).toHaveAttribute('href', '/specials');
  const shop = screen.getByRole('button', { name: 'Shop' });
  fireEvent.click(shop);
  expect(shop).toHaveAttribute('aria-expanded', 'false');
  expect(document.getElementById(shop.getAttribute('aria-controls')!)).toHaveAttribute('inert');
  const more = screen.getByRole('button', { name: 'More' });
  fireEvent.click(more);
  expect(more).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('link', { name: 'Reviews' })).toHaveAttribute('href', '/reviews');
  expect(screen.getByRole('link', { name: 'FAQs' })).toHaveAttribute('href', '/faqs');
  expect(screen.getByRole('link', { name: 'Blog' })).toHaveAttribute('href', '/blog');
  expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/contact');
  expect(screen.queryByRole('link', { name: 'Directions' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'About' }));
  expect(choose).toHaveBeenCalledTimes(1);
});
