import { fireEvent, render, screen } from '@testing-library/react';
import { SellerVerificationBadge } from './seller-verification-badge';

it('explains verification on keyboard focus and dismisses it with Escape', () => {
  render(<SellerVerificationBadge />);
  const badge = screen.getByRole('button', { name: 'Verified seller' });
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  fireEvent.focus(badge);
  expect(screen.getByRole('tooltip')).toHaveTextContent('Seller details verified by ShopNest.');
  expect(badge).toHaveAccessibleDescription('Seller details verified by ShopNest.');
  fireEvent.keyDown(badge, { key: 'Escape' });
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});
