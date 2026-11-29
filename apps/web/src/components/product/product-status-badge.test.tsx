import { render, screen } from '@testing-library/react';
import { getProductBadges, ProductBadgeList } from './product-status-badge';

it('keeps the actual discount and low stock visible while putting extra badges in an accessible overflow', () => {
  const badges = getProductBadges({ stockQuantity: 3, priceCents: 800, compareAtPriceCents: 1000, signals: {
    cartCount: 4, limitedStockThreshold: 5, soldCount: 70, recentSoldCount: 8,
    previousSoldCount: 2, newArrival: true, sellingFast: true, bestseller: true, trending: true,
  } });
  render(<ProductBadgeList badges={badges} />);
  expect(screen.getByText('20% off')).toBeInTheDocument();
  expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  expect(screen.getByText('Limited stock').closest('details')).toBeInTheDocument();
});
