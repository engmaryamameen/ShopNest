import { act, render, screen } from '@testing-library/react';
import { LimitedTimeDeals } from './limited-time-deals';
import type { LimitedTimeDealResponse } from '@/lib/api-types';

const refresh = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
jest.mock('@/components/product/storefront-product-card', () => ({ StorefrontProductCard: ({ product, beforeActions }: { product: { name: string }; beforeActions: React.ReactNode }) => <div>{product.name}{beforeActions}</div> }));

beforeEach(() => { jest.useFakeTimers(); jest.setSystemTime(new Date('2026-11-28T10:00:00Z')); refresh.mockClear(); });
afterEach(() => jest.useRealTimers());

it('hides the section when no timed deals exist', () => {
  const { container } = render(<LimitedTimeDeals deals={[]} />);
  expect(container).toBeEmptyDOMElement();
});

it('shows the deal and removes it at its actual deadline', () => {
  const deal = { id: 'a', name: 'Timed product', endsAt: '2026-11-28T10:00:05Z' } as LimitedTimeDealResponse;
  const { container } = render(<LimitedTimeDeals deals={[deal]} />);
  expect(screen.getByText('Timed product')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/shop?collection=limited');
  expect(container.querySelector('time')).toHaveAttribute('datetime', deal.endsAt);
  expect(screen.getByText('00h 00m 05s')).toBeInTheDocument();
  expect(container.querySelector('time')).toHaveClass('text-[#DC2626]');
  act(() => jest.advanceTimersByTime(2000));
  expect(screen.getByText('00h 00m 03s')).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(3051));
  expect(container).toBeEmptyDOMElement();
  expect(refresh).toHaveBeenCalled();
});

it('hides seconds for longer offers and uses amber and red as the end approaches', () => {
  const deal = { id: 'a', name: 'Timed product', endsAt: '2026-12-02T11:00:01Z' } as LimitedTimeDealResponse;
  const { container } = render(<LimitedTimeDeals deals={[deal]} />);
  expect(screen.getByText('4d 01h 00m')).toBeInTheDocument();
  expect(container.querySelector('time')).toHaveClass('text-slate-600');
  act(() => { jest.setSystemTime(new Date('2026-11-30T11:00:01Z')); jest.advanceTimersByTime(1000); });
  expect(container.querySelector('time')).toHaveClass('text-slate-600');
  expect(screen.getByText('1d 23h 59m')).toBeInTheDocument();
  act(() => { jest.setSystemTime(new Date('2026-12-01T11:00:01Z')); jest.advanceTimersByTime(1000); });
  expect(container.querySelector('time')).toHaveClass('text-amber-700');
  expect(screen.getByText('23h 59m 59s')).toBeInTheDocument();
  act(() => { jest.setSystemTime(new Date('2026-12-02T10:00:01Z')); jest.advanceTimersByTime(1000); });
  expect(container.querySelector('time')).toHaveClass('text-[#DC2626]');
});
