import { ProductStarIcon } from '@/components/ui/icons/product-icons';

export function ProductRating({
  average,
  count,
}: {
  average?: number | null;
  count?: number | null;
}) {
  if (!count || average == null || !Number.isFinite(average)) return null;
  return (
    <div
      className="mb-1 flex items-center gap-1 text-xs leading-5"
      aria-label={`${average.toFixed(1)} out of 5 stars, ${count} reviews`}
    >
      <ProductStarIcon className="size-3.5 text-amber-500" />
      <span className="font-medium text-slate-700">{average.toFixed(1)}</span>
      <span className="text-slate-500">({count.toLocaleString('en-US')})</span>
    </div>
  );
}
