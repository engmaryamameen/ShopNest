import { render, screen } from '@testing-library/react';
import { CartFeedbackOffer } from './cart-feedback-offer';

const line = {
  id: 'offer',
  quantity: 2,
  regularUnitPriceCents: 2000,
  directDiscountCents: 400,
  automaticDiscountCents: 200,
  couponDiscountCents: 0,
};
it('shows only savings actually applied to this line, including automatic offers', () => {
  const { rerender } = render(<CartFeedbackOffer line={line} />);
  expect(screen.getByRole('region', { name: 'Special offer' })).toHaveTextContent(
    '15% off this product',
  );
  expect(
    screen.getByText('You save $6.00 on these 2 items. Applied to your cart.'),
  ).toBeInTheDocument();
  rerender(
    <CartFeedbackOffer
      line={{
        ...line,
        quantity: 1,
        directDiscountCents: 0,
        automaticDiscountCents: 0,
        couponDiscountCents: 100,
      }}
    />,
  );
  expect(screen.getByRole('region', { name: 'Special offer' })).toHaveTextContent(
    '5% off this product',
  );
  expect(
    screen.getByText('You save $1.00 on this item. Applied to your cart.'),
  ).toBeInTheDocument();
});
it('omits the panel when the product has no confirmed discount', () => {
  const { rerender } = render(<CartFeedbackOffer />);
  expect(screen.queryByRole('region')).not.toBeInTheDocument();
  rerender(
    <CartFeedbackOffer line={{ ...line, directDiscountCents: 0, automaticDiscountCents: 0 }} />,
  );
  expect(screen.queryByRole('region')).not.toBeInTheDocument();
});
