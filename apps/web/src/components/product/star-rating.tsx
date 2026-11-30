function Star({ fillPercent }: { fillPercent: number }) {
  const path = 'm10 1.7 2.55 5.17 5.7.83-4.12 4.02.97 5.68L10 14.72 4.9 17.4l.97-5.68L1.75 7.7l5.7-.83L10 1.7Z';
  return (
    <span className="relative block size-4" aria-hidden="true">
      <svg viewBox="0 0 20 20" className="size-4 text-amber-500" fill="none" stroke="currentColor" strokeWidth="1.4"><path strokeLinecap="round" strokeLinejoin="round" d={path} /></svg>
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fillPercent}%` }}>
        <svg viewBox="0 0 20 20" className="size-4 max-w-none text-amber-500" fill="currentColor" stroke="currentColor" strokeWidth="1.4"><path strokeLinecap="round" strokeLinejoin="round" d={path} /></svg>
      </span>
    </span>
  );
}

export function StarRating({ average, count, soldCount = 0, targetId = 'reviews' }: { average: number; count: number; soldCount?: number; targetId?: string }) {
  const reviewCount = Number.isFinite(count) ? Math.max(0, count) : 0;
  const unitsSold = Number.isFinite(soldCount) ? Math.max(0, soldCount) : 0;
  const rating = reviewCount && Number.isFinite(average) ? Math.max(0, Math.min(5, average)) : 0;
  const label = [unitsSold ? `${unitsSold} sold` : '', reviewCount ? `${rating.toFixed(1)} out of 5 stars, ${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'}` : 'No reviews yet'].filter(Boolean).join(', ');
  return (
    <a href={`#${targetId}`} aria-label={label} onClick={targetId.startsWith('preview-') ? event => { event.preventDefault(); document.getElementById(targetId)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }); } : undefined} className="inline-flex items-center gap-1.5 rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">
      {reviewCount > 0 && <span className="font-semibold text-slate-800" aria-hidden="true">{rating.toFixed(1)}</span>}
      <span className="flex gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => <Star key={i} fillPercent={Math.max(0, Math.min(100, (rating - i) * 100))} />)}
      </span>
      {unitsSold > 0 && <span className="text-slate-600" aria-hidden="true">{unitsSold.toLocaleString('en-US')} sold</span>}
      <span className="text-[var(--shopnest-action)]" aria-hidden="true">{reviewCount ? `(${reviewCount.toLocaleString('en-US')})` : 'No reviews yet'}</span>
    </a>
  );
}
