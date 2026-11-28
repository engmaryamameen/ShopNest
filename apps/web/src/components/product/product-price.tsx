import { calculateDiscountPercentage, formatPrice } from '@/lib/format-price';

export function ProductPrice({
  priceCents,
  compareAtPriceCents,
  available = true,
  showCurrentPrice = true,
}: {
  priceCents: number;
  compareAtPriceCents?: number | null;
  available?: boolean;
  showCurrentPrice?: boolean;
}) {
  if (!available)
    return <p className="flex min-h-7 items-center text-sm text-slate-500">Not priced</p>;
  const discount = calculateDiscountPercentage(priceCents, compareAtPriceCents);
  if (!showCurrentPrice && discount === null) return null;
  return (
    <div className="flex min-h-7 flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
      {showCurrentPrice && (
        <span className="text-lg font-bold leading-7 tracking-tight sm:text-xl">
          {formatPrice(priceCents)}
        </span>
      )}
      {discount !== null && (
        <>
          <span className="relative text-xs text-slate-500 line-through">
            <span className="sr-only">Original price </span>
            {formatPrice(compareAtPriceCents!)}
          </span>
          {discount > 0 && (
            <span className="text-[11px] font-medium text-emerald-700">−{discount}%</span>
          )}
        </>
      )}
    </div>
  );
}
