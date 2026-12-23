import { act, renderHook } from '@testing-library/react';
import { useUserStore } from '@/store/user.store';
import { clearShoppingActivity, recordShoppingActivity, setShoppingPersonalization, shoppingContext, useShoppingContext } from './shopping-activity';

const id = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
describe('bounded shopping activity', () => {
  beforeEach(() => {
    sessionStorage.clear(); localStorage.clear(); useUserStore.setState({ user: null }); setShoppingPersonalization(true);
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '0' });
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: false });
  });
  it('keeps twelve recent unique views/clicks and five completed searches, expiring at 24 hours', () => {
    jest.useFakeTimers();
    for (let index = 0; index < 18; index++) { recordShoppingActivity('views', id(index)); recordShoppingActivity('clicks', id(index)); recordShoppingActivity('searches', `query ${index}`); }
    recordShoppingActivity('views', id(17));
    expect(shoppingContext()).toMatchObject({ viewedProductIds: Array.from({ length: 12 }, (_, index) => id(index + 6)), searchTerms: ['query 13', 'query 14', 'query 15', 'query 16', 'query 17'] });
    jest.advanceTimersByTime(24 * 60 * 60_000 + 1);
    expect(shoppingContext().viewedProductIds).toEqual([]);
    jest.useRealTimers();
  });
  it('separates accounts and pauses activity without blocking catalog browsing', () => {
    recordShoppingActivity('views', id(1));
    useUserStore.setState({ user: { id: id(9), email: 'fixture@example.invalid', role: 'CUSTOMER', emailVerifiedAt: null } });
    expect(shoppingContext().viewedProductIds).toEqual([]);
    recordShoppingActivity('views', id(2));
    setShoppingPersonalization(false);
    recordShoppingActivity('views', id(3));
    expect(shoppingContext()).toMatchObject({ enabled: false, viewedProductIds: [] });
    setShoppingPersonalization(true);
    expect(shoppingContext().viewedProductIds).toEqual([]);
    useUserStore.setState({ user: null });
    expect(shoppingContext().viewedProductIds).toEqual([id(1)]);
  });
  it('honors privacy signals and rejects invalid product IDs or malformed storage', () => {
    sessionStorage.setItem('shopnest.shopping-activity.v1.guest', '{broken');
    recordShoppingActivity('views', 'invalid');
    expect(shoppingContext().viewedProductIds).toEqual([]);
    Object.defineProperty(navigator, 'globalPrivacyControl', { configurable: true, value: true });
    recordShoppingActivity('views', id(1));
    expect(shoppingContext().enabled).toBe(false);
  });
  it('updates the UI when activity is cleared or personalization changes', () => {
    const hook = renderHook(useShoppingContext);
    act(() => recordShoppingActivity('searches', 'headphones'));
    expect(hook.result.current.context.searchTerms).toEqual(['headphones']);
    act(clearShoppingActivity);
    expect(hook.result.current.context.searchTerms).toEqual([]);
    act(() => setShoppingPersonalization(false));
    expect(hook.result.current.context.enabled).toBe(false);
  });
});
