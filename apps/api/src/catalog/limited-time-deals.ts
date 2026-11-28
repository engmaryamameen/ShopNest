import { calculatePrices, discountAmount, type PriceInput, type PricingPromotion } from '../pricing/price-calculator';

type TimedPromotion = PricingPromotion & { endsAt: Date | string };

/** Return the first actual end of a discount applied to this individual offer. */
export function limitedOfferEndsAt(input: PriceInput, automatic: TimedPromotion[], now: Date): Date | null {
  const deadlines: Date[] = [];
  const end = input.discountEndsAt ? new Date(input.discountEndsAt) : null;
  const starts = input.discountStartsAt ? new Date(input.discountStartsAt) : null;
  if (
    input.discountEnabled && end && end > now && (!starts || starts <= now) &&
    discountAmount({ type: input.discountType ?? 'PERCENT', value: input.discountValue ?? 0 }, input.priceCents) > 0
  ) deadlines.push(end);

  const applied = calculatePrices([input], automatic, null, now).lines[0]?.promotionIds ?? [];
  for (const promotion of automatic) {
    const promotionEnd = new Date(promotion.endsAt);
    if (applied.includes(promotion.id) && promotionEnd > now) deadlines.push(promotionEnd);
  }
  return deadlines.sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
}
