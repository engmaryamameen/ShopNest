import { render, screen } from '@testing-library/react';
import { ProductCartControl } from './product-cart-control';

it('shows the normal add action while loading the cart, then shows the existing quantity', () => {
  const props = { name: 'Headphones', unavailable: false, addToCart: jest.fn() };
  const { rerender } = render(<ProductCartControl {...props} cartLoading />);
  const button = screen.getByRole('button', { name: 'Add Headphones to cart' });
  expect(button).toHaveTextContent('Add to cart');
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(screen.queryByText('Loading…')).not.toBeInTheDocument();

  rerender(<ProductCartControl {...props} cartQuantity={2} maxQuantity={5} />);
  expect(screen.getByLabelText('Quantity of Headphones in cart')).toHaveTextContent('2');
  expect(screen.getByRole('button', { name: 'Increase quantity for Headphones' })).toBeEnabled();
});

it('keeps the add label stable during a cart action and prevents duplicate clicks', () => {
  render(<ProductCartControl name="Headphones" unavailable={false} addToCart={jest.fn()} cartPending />);
  expect(screen.getByRole('button', { name: 'Add Headphones to cart' })).toHaveTextContent('Add to cart');
  expect(screen.getByRole('button', { name: 'Add Headphones to cart' })).toBeDisabled();
});
