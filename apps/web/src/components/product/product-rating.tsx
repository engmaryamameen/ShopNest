import { ProductStarIcon } from '@/components/ui/icons/product-icons';

export function ProductRating({
  average,
  count,
  showEmpty = false,
}: {
  average?: number | null;
  count?: number | null;
  showEmpty?: boolean;
}) {
  if ((!count || average == null || !Number.isFinite(average)) && !showEmpty) return null;
  count = Math.max(0, count ?? 0);
  const rating = Math.max(0, Math.min(5, count && Number.isFinite(average) ? average! : 0));
  const stars = Math.round(rating * 2) / 2;
  return (
    <div
      className="flex min-w-0 items-center gap-1.5 leading-5 @min-[230px]/card:gap-2"
      aria-label={`${rating.toFixed(1)} out of 5 stars, ${count} reviews`}
    >
      <span className="flex shrink-0 gap-0.5 @min-[230px]/card:gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <span key={index} className="relative block size-3 @min-[230px]/card:size-4">
            <ProductStarIcon className="size-3 text-slate-200 @min-[230px]/card:size-4" />
            {stars > index && (
              <span
                className={`absolute inset-y-0 left-0 overflow-hidden ${stars - index >= 1 ? 'w-full' : 'w-1/2'}`}
              >
                <ProductStarIcon className="size-3 max-w-none text-[#FBBD23] @min-[230px]/card:size-4" />
              </span>
            )}
          </span>
        ))}
      </span>
      <span className="min-w-0 truncate text-[10px] font-bold text-[#6B7280] @min-[230px]/card:text-sm">
        {count > 0 && <span className="mr-1 text-slate-700">{rating.toFixed(1)}</span>}(
        {count.toLocaleString('en-US')})
      </span>
    </div>
  );
}
