import { render, screen } from '@testing-library/react';
import { NewArrivals } from './new-arrival';

jest.mock('next/image', () => ({ __esModule: true, default: () => null }));
jest.mock('./subcategory-images', () => ({
  SUBCATEGORY_IMAGES: { audio: {}, gaming: {}, clothing: {}, books: {}, fitness: {}, furniture: {} },
}));

it('keeps the ranked order, skips missing images, and shows at most five categories', () => {
  const categories = ['missing-image', 'audio', 'gaming', 'clothing', 'books', 'fitness', 'furniture'].map((slug, index) => ({
    id: String(index), name: slug, slug, latestProductAt: '2026-01-01T00:00:00.000Z',
  }));
  render(<NewArrivals categories={categories} />);
  const links = screen.getAllByRole('link', { name: /Shop new arrivals in/ });
  expect(links.map((link) => link.getAttribute('aria-label'))).toEqual([
    'Shop new arrivals in audio', 'Shop new arrivals in gaming',
    'Shop new arrivals in clothing', 'Shop new arrivals in books', 'Shop new arrivals in fitness',
  ]);
  expect(links[0]).toHaveAttribute('href', '/shop?category=audio&sortBy=createdAt&sortOrder=desc');
});

it('omits the section when there are no categories with images', () => {
  const { container } = render(<NewArrivals categories={[]} />);
  expect(container).toBeEmptyDOMElement();
});
