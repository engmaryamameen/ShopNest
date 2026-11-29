import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ImgHTMLAttributes } from 'react';
import { api } from '@/lib/api';
import { HeroCarousel } from './hero-carousel';
import { heroQueryKeys } from './hero-query-keys';
import type { HeroPromotions } from './get-hero-promotions';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({
    fill: _fill,
    priority: _priority,
    quality: _quality,
    ...props
  }: ImgHTMLAttributes<HTMLImageElement> & {
    fill?: boolean;
    priority?: boolean;
    quality?: number;
  }) => (
    // Test double for Next's optimized image component.
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} alt={props.alt} />
  ),
}));
jest.mock('@/lib/api', () => ({ api: { categoryPromotion: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  window.matchMedia = jest.fn().mockReturnValue({
    matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn(),
  });
});

function renderHero(maxDiscountPercent: number | null, promotions: HeroPromotions = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <HeroCarousel promotions={{
        fashion: { maxDiscountPercent },
        electronics: { maxDiscountPercent: null },
        'home-furniture': { maxDiscountPercent: null },
        appliances: { maxDiscountPercent: null },
        beauty: { maxDiscountPercent: null },
        groceries: { maxDiscountPercent: null },
        'baby-kids': { maxDiscountPercent: null },
        'sports-outdoors': { maxDiscountPercent: null },
        'automotive-tools': { maxDiscountPercent: null },
        'books-stationery': { maxDiscountPercent: null },
        'pet-supplies': { maxDiscountPercent: null },
        ...promotions,
      }} />
    </QueryClientProvider>,
  );
  return client;
}

it('shows normal collection copy and a real category link without a discount claim', () => {
  renderHero(null);
  expect(screen.getByRole('heading', { name: 'Find your style.' })).toBeInTheDocument();
  expect(screen.queryByText(/% off/)).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Shop now' })).toHaveAttribute('href', '/shop?category=fashion');
  expect(screen.getByRole('button', { name: 'Next slide' })).toBeInTheDocument();
});

it('opens with the strongest live category saving and preserves the order during a price refresh', async () => {
  const client = renderHero(null, {
    beauty: { maxDiscountPercent: 24 },
    electronics: { maxDiscountPercent: 10 },
  });
  expect(screen.getByRole('heading', { name: 'Up to 24% off!' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Shop now' })).toHaveAttribute('href', '/shop?category=beauty');
  jest.mocked(api.categoryPromotion).mockResolvedValue({ maxDiscountPercent: null });
  await act(async () => {
    await client.invalidateQueries({ queryKey: heroQueryKeys.promotion('beauty') });
  });
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Time for yourself.' })).toBeInTheDocument());
  expect(screen.getByRole('link', { name: 'Shop now' })).toHaveAttribute('href', '/shop?category=beauty');
  fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
  expect(screen.getByRole('heading', { name: 'Up to 10% off!' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Shop now' })).toHaveAttribute('href', '/shop?category=electronics');
});

it('navigates collections with their own links and keeps category promotions separate', () => {
  renderHero(37);
  const collections = [
    ['Stay connected.', '/shop?category=electronics'],
    ['Make yourself at home.', '/shop?category=home-furniture'],
    ['Simplify your day.', '/shop?category=appliances'],
    ['Time for yourself.', '/shop?category=beauty'],
    ['Fill your basket.', '/shop?category=groceries'],
    ['For little ones.', '/shop?category=baby-kids'],
    ['Get moving.', '/shop?category=sports-outdoors'],
    ['Get it done.', '/shop?category=automotive-tools'],
    ['Turn a new page.', '/shop?category=books-stationery'],
    ['Care for your pet.', '/shop?category=pet-supplies'],
  ];
  for (const [title, href] of collections) {
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Up to 37% off!' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Shop now' })).toHaveAttribute('href', href);
  }
  fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
  expect(screen.getByRole('heading', { name: 'Up to 37% off!' })).toBeInTheDocument();
});

it('shows the current category saving and removes the claim when the discount ends', async () => {
  const client = renderHero(37);
  expect(screen.getByRole('heading', { name: 'Up to 37% off!' })).toBeInTheDocument();
  expect(screen.getByText('On selected items. Explore current offers.')).toBeInTheDocument();
  jest.mocked(api.categoryPromotion).mockResolvedValue({ maxDiscountPercent: null });
  await act(async () => {
    await client.invalidateQueries({ queryKey: heroQueryKeys.promotion('fashion') });
  });
  await waitFor(() => expect(screen.queryByText(/% off/)).not.toBeInTheDocument());
  expect(screen.getByRole('heading', { name: 'Find your style.' })).toBeInTheDocument();
});

it('falls back to collection copy when current promotion data cannot be verified', async () => {
  const client = renderHero(37);
  jest.mocked(api.categoryPromotion).mockRejectedValue(new Error('Unavailable'));
  await act(async () => {
    await client.invalidateQueries({ queryKey: heroQueryKeys.promotion('fashion') });
  });
  await waitFor(() => expect(screen.queryByText(/% off/)).not.toBeInTheDocument());
});
