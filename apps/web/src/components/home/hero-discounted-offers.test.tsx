import { act, fireEvent, render, screen } from '@testing-library/react';
import type { HeroDiscountedProduct } from './hero-features.types';
import { HeroDiscountedOffers } from './hero-discounted-offers';
import { HERO_ROTATION_DELAY_MS } from './use-hero-carousel';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));
jest.mock('./hero-product-image', () => ({
  HeroProductImage: ({ onReady }: { onReady: () => void }) => (
    // A native image lets the test signal when each slide has finished loading.
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" data-testid="offer-image" onLoad={onReady} />
  ),
}));

const products: HeroDiscountedProduct[] = [
  { id: 'controller', name: 'Controller', slug: 'controller', priceCents: 2766,
    compareAtPriceCents: 2974, stockQuantity: 2, imageUrl: '/controller.jpg', offerId: 'one' },
  { id: 'headset', name: 'Headset', slug: 'headset', priceCents: 2640,
    compareAtPriceCents: 2838, stockQuantity: 2, imageUrl: '/headset.jpg', offerId: 'two' },
];

beforeEach(() => {
  jest.useFakeTimers();
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn(),
  });
});
afterEach(() => jest.useRealTimers());

it('rotates complete offers, keeps the hovered card stable, then resumes and wraps without dots', () => {
  render(<HeroDiscountedOffers products={products} />);
  screen.getAllByTestId('offer-image').forEach((image) => fireEvent.load(image));
  const carousel = screen.getByRole('region', { name: 'Discounted products' });
  expect(screen.getByRole('link')).toHaveAttribute('href', '/products/controller');
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  const headset = screen.getByRole('link');
  expect(headset).toHaveAttribute('href', '/products/headset');
  expect(headset).toHaveAccessibleName('Shop Headset, save $1.98');
  expect(headset).toHaveTextContent('$26.40');
  fireEvent.mouseEnter(carousel);
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 3));
  expect(screen.getByRole('link')).toBe(headset);
  fireEvent.mouseLeave(carousel);
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  expect(screen.getByRole('link')).toHaveAttribute('href', '/products/controller');
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(screen.getByRole('button')).toHaveAccessibleName('Pause discounted offers');
});

it('pauses during keyboard focus and keeps inactive product links out of the tab order', () => {
  render(<HeroDiscountedOffers products={products} />);
  screen.getAllByTestId('offer-image').forEach((image) => fireEvent.load(image));
  fireEvent.focus(screen.getByRole('link'));
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 2));
  expect(screen.getByRole('link')).toHaveAttribute('href', '/products/controller');
  expect(screen.getAllByRole('link', { hidden: true })[1]).toHaveAttribute('tabindex', '-1');
});
