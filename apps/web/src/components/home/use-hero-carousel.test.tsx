import { act, renderHook } from '@testing-library/react';
import { HERO_ROTATION_DELAY_MS, useHeroCarousel } from './use-hero-carousel';

let mockPathname = '/';
jest.mock('next/navigation', () => ({ usePathname: () => mockPathname }));
let reducedMotion = false;
beforeEach(() => {
  jest.useFakeTimers();
  mockPathname = '/';
  reducedMotion = false;
  window.matchMedia = jest.fn().mockImplementation(() => ({
    matches: reducedMotion,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
});
afterEach(() => jest.useRealTimers());

it('waits for imagery before rotating and freezes the background during account overlays', () => {
  const { result, rerender } = renderHook(() => useHeroCarousel(3));
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  expect(result.current.activeIndex).toBe(0);
  act(() => {
    result.current.markLoaded(1);
    result.current.markLoaded(2);
  });
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  expect(result.current.activeIndex).toBe(1);
  mockPathname = '/login';
  rerender();
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 2));
  expect(result.current.activeIndex).toBe(1);
  mockPathname = '/';
  rerender();
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  expect(result.current.activeIndex).toBe(2);
});

it('wraps manual selections and resumes after a full interval unless explicitly paused', () => {
  const { result } = renderHook(() => useHeroCarousel(3));
  act(() => {
    result.current.markLoaded(0);
    result.current.selectSlide(-1);
  });
  expect(result.current.activeIndex).toBe(2);
  expect(result.current.userPaused).toBe(false);
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS - 1));
  expect(result.current.activeIndex).toBe(2);
  act(() => jest.advanceTimersByTime(1));
  expect(result.current.activeIndex).toBe(0);
  act(() => result.current.toggleAutoplay());
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 2));
  expect(result.current.activeIndex).toBe(0);
});

it('restarts the reading interval after manual navigation and resumes after hover or keyboard focus', () => {
  const { result } = renderHook(() => useHeroCarousel(3));
  act(() => { result.current.markLoaded(1); result.current.markLoaded(2); });
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS - 1000));
  act(() => result.current.selectSlide(1));
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS - 1));
  expect(result.current.activeIndex).toBe(1);
  act(() => result.current.setHoverPaused(true));
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 2));
  expect(result.current.activeIndex).toBe(1);
  act(() => { result.current.setHoverPaused(false); result.current.setFocusPaused(true); });
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 2));
  expect(result.current.activeIndex).toBe(1);
  act(() => result.current.setFocusPaused(false));
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS));
  expect(result.current.activeIndex).toBe(2);
});

it('respects reduced motion instead of starting an automatic slideshow', () => {
  reducedMotion = true;
  const { result } = renderHook(() => useHeroCarousel(3));
  act(() => result.current.markLoaded(1));
  act(() => jest.advanceTimersByTime(HERO_ROTATION_DELAY_MS * 2));
  expect(result.current.reducedMotion).toBe(true);
  expect(result.current.activeIndex).toBe(0);
  act(() => result.current.selectSlide(1));
  expect(result.current.activeIndex).toBe(1);
});
