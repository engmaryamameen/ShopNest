import { act, fireEvent, render } from '@testing-library/react';
import { RecommendationExposure } from './recommendation-exposure';
import { api } from '@/lib/api';
import { recommendationTokenFor } from '@/lib/recommendation-attribution';

jest.mock('@/lib/api', () => ({ api: { recordRecommendationEvent: jest.fn() } }));
describe('visible recommendation measurement', () => {
  let notify: IntersectionObserverCallback;
  let visibility: DocumentVisibilityState;
  const event = (ratio: number) => act(() => notify([{ isIntersecting: ratio > 0, intersectionRatio: ratio } as IntersectionObserverEntry], {} as IntersectionObserver));
  beforeEach(() => {
    jest.useFakeTimers();
    visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '0' });
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: false });
    global.IntersectionObserver = jest.fn().mockImplementation(callback => { notify = callback; return { observe: jest.fn(), disconnect: jest.fn() }; });
    jest.mocked(api.recordRecommendationEvent).mockReset().mockResolvedValue({ accepted: true });
    sessionStorage.clear();
  });
  afterEach(() => { jest.useRealTimers(); });
  const show = () => render(<RecommendationExposure product={{ id: 'product', slug: 'desk-fan' }} token="signed"><button aria-label="View details for fan">Fan</button><button>Add to cart</button></RecommendationExposure>);
  it('waits for continuous half visibility, deduplicates retries, and does not count offscreen cards', () => {
    show();
    event(0.4); act(() => jest.advanceTimersByTime(2000));
    expect(api.recordRecommendationEvent).not.toHaveBeenCalled();
    event(0.5); act(() => jest.advanceTimersByTime(700)); event(0);
    act(() => jest.advanceTimersByTime(1000));
    expect(api.recordRecommendationEvent).not.toHaveBeenCalled();
    event(0.6); act(() => jest.advanceTimersByTime(1000));
    expect(api.recordRecommendationEvent).toHaveBeenCalledTimes(1);
    expect(api.recordRecommendationEvent).toHaveBeenCalledWith({ token: 'signed', productId: 'product', type: 'impression' });
    event(0); event(1); act(() => jest.advanceTimersByTime(2000));
    expect(api.recordRecommendationEvent).toHaveBeenCalledTimes(1);
  });
  it('pauses exposure while a tab is hidden and clears pending work on unmount', () => {
    const view = show();
    event(1); act(() => jest.advanceTimersByTime(500));
    visibility = 'hidden'; fireEvent(document, new Event('visibilitychange'));
    act(() => jest.advanceTimersByTime(2000));
    expect(api.recordRecommendationEvent).not.toHaveBeenCalled();
    visibility = 'visible'; fireEvent(document, new Event('visibilitychange'));
    act(() => jest.advanceTimersByTime(500)); view.unmount(); act(() => jest.advanceTimersByTime(1000));
    expect(api.recordRecommendationEvent).not.toHaveBeenCalled();
  });
  it('records explicit detail clicks and retains cart attribution without inventing successful cart events', () => {
    const view = show();
    fireEvent.click(view.getByRole('button', { name: 'View details for fan' }));
    expect(api.recordRecommendationEvent).toHaveBeenCalledWith({ token: 'signed', productId: 'product', type: 'click' });
    expect(recommendationTokenFor('/products/desk-fan')).toBe('signed');
    fireEvent.click(view.getByRole('button', { name: 'Add to cart' }));
    expect(api.recordRecommendationEvent).toHaveBeenCalledTimes(1);
  });
  it.each(['dnt', 'gpc'])('honors %s without disabling the product UI', signal => {
    Object.defineProperty(navigator, signal === 'dnt' ? 'doNotTrack' : 'globalPrivacyControl', { configurable: true, value: signal === 'dnt' ? '1' : true });
    const view = show();
    fireEvent.click(view.getByRole('button', { name: 'View details for fan' }));
    expect(api.recordRecommendationEvent).not.toHaveBeenCalled();
    expect(recommendationTokenFor('/products/desk-fan')).toBeUndefined();
  });
});
