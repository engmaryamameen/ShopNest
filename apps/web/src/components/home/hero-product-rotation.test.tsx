import { act, fireEvent, render, screen } from '@testing-library/react';
import { HeroProductRotation } from './hero-product-rotation';
import { HERO_ROTATION_DELAY_MS } from './use-hero-carousel';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));
jest.mock('./hero-product-image', () => ({
  HeroProductImage: ({ onReady }: { onReady: () => void }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" data-testid="preview-image" onLoad={onReady} />
  ),
}));
const products = [
  { id: 'one', title: 'Black shoes', href: '/products/black-shoes', imageUrl: '/black.jpg' },
  { id: 'two', title: 'White shoes', href: '/products/white-shoes', imageUrl: '/white.jpg' },
];

beforeEach(() => {
  jest.useFakeTimers();
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn(),
  });
});
afterEach(() => jest.useRealTimers());

it('rotates product destinations while preserving the footwear collection link and hover pause', () => {
  render(<HeroProductRotation variant="feature" title="Find your next pair" products={products}
    href="/shop?category=shoes" actionLabel="Explore footwear" />);
  screen.getAllByTestId('preview-image').forEach((image) => fireEvent.load(image));
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  expect(screen.getByRole('link', { name: /White shoes/ })).toHaveAttribute('href', '/products/white-shoes');
  expect(screen.getByRole('link', { name: 'Explore footwear' })).toHaveAttribute('href', '/shop?category=shoes');
  const card = screen.getByRole('article', { name: 'Find your next pair' });
  fireEvent.mouseEnter(card);
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 2));
  expect(screen.getByRole('link', { name: /White shoes/ })).toBeVisible();
  fireEvent.mouseLeave(card);
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  expect(screen.getByRole('link', { name: /Black shoes/ })).toHaveAttribute('href', '/products/black-shoes');
});

it('keeps a single-product tile usable without unnecessary rotation controls', () => {
  render(<HeroProductRotation variant="tile" title="Headsets" products={products.slice(0, 1)} />);
  expect(screen.getByText('Headsets')).toBeVisible();
  expect(screen.getByRole('link')).toHaveAttribute('href', '/products/black-shoes');
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
