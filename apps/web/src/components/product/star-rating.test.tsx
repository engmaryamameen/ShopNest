import { render, screen } from '@testing-library/react';
import { StarRating } from './star-rating';

test('shows the score, stars and linked review count', () => {
  const { container } = render(<StarRating average={4.7} count={1892} />);
  const link = screen.getByRole('link', { name: '4.7 out of 5 stars, 1892 reviews' });
  expect(link).toHaveAttribute('href', '#reviews');
  expect(link).toHaveTextContent('4.7');
  expect(link).toHaveTextContent('(1,892)');
  expect(container.querySelectorAll('svg')).toHaveLength(10);
});

test('shows empty stars and an unrated label when there are no reviews', () => {
  render(<StarRating average={0} count={0} />);
  const link = screen.getByRole('link', { name: 'No reviews yet' });
  expect(link).toHaveTextContent('No reviews yet');
  expect(link).not.toHaveTextContent('–');
});
