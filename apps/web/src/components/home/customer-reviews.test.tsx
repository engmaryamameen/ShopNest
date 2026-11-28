import { render, screen } from '@testing-library/react';
import { CustomerReviews } from './customer-reviews';
import type { StorefrontReviewPageResponse } from '@/lib/api-types';

jest.mock('./customer-reviews.module.css', () => ({ row: 'row', track: 'track', group: 'group', card: 'card', copy: 'copy', paused: 'paused', reverse: 'reverse' }));

it('hides the section when there are no reviews', () => {
  const { container } = render(<CustomerReviews reviews={[]} />);
  expect(container).toBeEmptyDOMElement();
});

it('shows published review content, its true rating and seller', () => {
  const review = { id: 'review-1', rating: 4, title: 'Good quality', body: 'The item arrived as expected.', productName: 'Example product', productSlug: 'example-product', vendorName: 'Example seller', createdAt: '2026-11-28T00:00:00Z' } satisfies StorefrontReviewPageResponse['items'][number];
  render(<CustomerReviews reviews={[review]} />);
  expect(screen.getByRole('heading', { name: /our happy customers/i })).toBeInTheDocument();
  expect(screen.getAllByLabelText('4 out of 5 stars').filter((node) => !node.closest('[aria-hidden="true"]'))).toHaveLength(1);
  expect(screen.getAllByText(review.body).length).toBeGreaterThan(0);
  expect(screen.getAllByText('Example seller').length).toBeGreaterThan(0);
  expect(screen.queryByRole('button', { name: /pause reviews/i })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Get started' })).toHaveAttribute('href', '/register');
});

it('links signed-in customers to all reviews', () => {
  const review = { id: 'r', rating: 5, title: null, body: 'A good purchase.', productName: 'Product', productSlug: 'product', vendorName: 'Seller', createdAt: '2026-11-28T00:00:00Z' } satisfies StorefrontReviewPageResponse['items'][number];
  render(<CustomerReviews reviews={[review]} initialAuthenticated />);
  expect(screen.getByRole('link', { name: 'View all reviews' })).toHaveAttribute('href', '/reviews');
});
