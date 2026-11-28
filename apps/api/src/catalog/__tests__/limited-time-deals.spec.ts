import { limitedOfferEndsAt } from '../limited-time-deals';
import type { PriceInput, PricingPromotion } from '../../pricing/price-calculator';

const now = new Date('2026-11-28T10:00:00Z');
const offer: PriceInput = { id: 'offer', productId: 'product', vendorId: 'vendor', categoryId: 'audio', priceCents: 1000, quantity: 1, taxable: false };
const promotion = (id: string, value: number, endsAt: string, overrides: Partial<PricingPromotion> = {}) => ({
  id, code: id, scope: 'PLATFORM', vendorId: null, type: 'PERCENT' as const, value, endsAt, ...overrides,
});

test('uses the end of an active direct discount and ignores expired, future, and zero discounts', () => {
  const direct = { ...offer, discountEnabled: true, discountValue: 10, discountStartsAt: '2026-11-28T09:00:00Z', discountEndsAt: '2026-11-29T10:00:00Z' };
  expect(limitedOfferEndsAt(direct, [], now)).toEqual(new Date('2026-11-29T10:00:00Z'));
  expect(limitedOfferEndsAt({ ...direct, discountStartsAt: '2026-12-01T00:00:00Z' }, [], now)).toBeNull();
  expect(limitedOfferEndsAt({ ...direct, discountEndsAt: '2026-11-28T09:00:00Z' }, [], now)).toBeNull();
  expect(limitedOfferEndsAt({ ...direct, discountValue: 0 }, [], now)).toBeNull();
});

test('uses the applied automatic promotion, not a stronger non-matching or ineligible one', () => {
  const available = promotion('chosen', 10, '2026-12-01T10:00:00Z');
  const wrong = promotion('wrong', 90, '2026-11-29T10:00:00Z', { categoryIds: ['other'] });
  const minimum = promotion('minimum', 90, '2026-11-29T10:00:00Z', { minSubtotalCents: 5000 });
  expect(limitedOfferEndsAt(offer, [wrong, minimum, available], now)).toEqual(new Date('2026-12-01T10:00:00Z'));
  expect(limitedOfferEndsAt(offer, [wrong, minimum], now)).toBeNull();
});

test('uses the earlier end when a direct discount and the winning automatic promotion both apply', () => {
  const direct = { ...offer, discountEnabled: true, discountValue: 10, discountEndsAt: '2026-12-02T10:00:00Z' };
  expect(limitedOfferEndsAt(direct, [promotion('auto', 5, '2026-11-29T10:00:00Z')], now)).toEqual(new Date('2026-11-29T10:00:00Z'));
});
