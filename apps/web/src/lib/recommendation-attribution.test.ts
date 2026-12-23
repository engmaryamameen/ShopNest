import { recommendationTokenFor, rememberRecommendation } from './recommendation-attribution';

describe('bounded recommendation attribution', () => {
  beforeEach(() => {
    sessionStorage.clear();
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '0' });
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: false });
    jest.useFakeTimers();
  });
  afterEach(() => jest.useRealTimers());
  it('expires, stays scoped to the chosen product, and keeps at most twenty entries', () => {
    for (let index = 0; index < 25; index++) rememberRecommendation(`/products/${index}`, `ticket-${index}`);
    expect(recommendationTokenFor('/products/0')).toBeUndefined();
    expect(recommendationTokenFor('/products/24')).toBe('ticket-24');
    expect(recommendationTokenFor('/products/unrelated')).toBeUndefined();
    jest.advanceTimersByTime(30 * 60_000 + 1);
    expect(recommendationTokenFor('/products/24')).toBeUndefined();
  });
  it('tolerates unavailable or malformed storage', () => {
    sessionStorage.setItem('shopnest.recommendation-attribution.v1', '{broken');
    expect(recommendationTokenFor('/products/one')).toBeUndefined();
    expect(() => rememberRecommendation('/products/one', 'ticket')).not.toThrow();
  });
});
