import type { ReactNode } from 'react';

export type ProductSignalData = {
  limitedStockThreshold: number;
  soldCount: number;
  recentSoldCount: number;
  previousSoldCount: number;
  cartCount?: number;
  newArrival: boolean;
  sellingFast: boolean;
  bestseller: boolean;
  trending: boolean;
};

export type BadgeKind = 'discount' | 'new' | 'limited' | 'fast' | 'bestseller' | 'trending' | 'onlyLeft' | 'out';

const appearance: Record<BadgeKind, string> = {
  discount: 'bg-rose-600 text-white',
  new: 'bg-emerald-50 text-emerald-800',
  limited: 'bg-amber-50 text-amber-900',
  fast: 'bg-red-50 text-red-800',
  bestseller: 'bg-violet-50 text-violet-800',
  trending: 'bg-sky-50 text-sky-800',
  onlyLeft: 'bg-orange-50 text-orange-800',
  out: 'bg-slate-100 text-slate-600',
};

function BadgeIcon({ kind }: { kind: BadgeKind }) {
  if (kind === 'discount') return <svg aria-hidden="true" viewBox="0 0 100 100" fill="currentColor" fillRule="evenodd" className="size-4 shrink-0"><path d="M 93.60 47.31 Q 96.00 50.00 93.60 52.69 L 86.86 60.24 Q 85.66 61.59 85.84 63.38 L 86.86 73.46 Q 87.21 77.04 83.70 77.80 L 73.80 79.96 Q 72.04 80.34 71.13 81.89 L 66.03 90.64 Q 64.21 93.75 60.92 92.30 L 51.65 88.22 Q 50.00 87.50 48.35 88.22 L 39.08 92.30 Q 35.79 93.75 33.97 90.64 L 28.87 81.89 Q 27.96 80.34 26.20 79.96 L 16.30 77.80 Q 12.79 77.04 13.14 73.46 L 14.16 63.38 Q 14.34 61.59 13.14 60.24 L 6.40 52.69 Q 4.00 50.00 6.40 47.31 L 13.14 39.76 Q 14.34 38.41 14.16 36.62 L 13.14 26.54 Q 12.79 22.96 16.30 22.20 L 26.20 20.04 Q 27.96 19.66 28.87 18.11 L 33.97 9.36 Q 35.79 6.25 39.08 7.70 L 48.35 11.78 Q 50.00 12.50 51.65 11.78 L 60.92 7.70 Q 64.21 6.25 66.03 9.36 L 71.13 18.11 Q 72.04 19.66 73.80 20.04 L 83.70 22.20 Q 87.21 22.96 86.86 26.54 L 85.84 36.62 Q 85.66 38.41 86.86 39.76 Z M 37.5 28 A 9.5 9.5 0 1 0 37.5 47 A 9.5 9.5 0 1 0 37.5 28 Z M 37.5 32.8 A 4.7 4.7 0 1 1 37.5 42.2 A 4.7 4.7 0 1 1 37.5 32.8 Z M 64.5 53 A 9.5 9.5 0 1 0 64.5 72 A 9.5 9.5 0 1 0 64.5 53 Z M 64.5 57.8 A 4.7 4.7 0 1 1 64.5 67.2 A 4.7 4.7 0 1 1 64.5 57.8 Z M 60.5 32.9 A 3.25 3.25 0 0 1 65.5 37.1 L 41.5 66.1 A 3.25 3.25 0 0 1 36.5 61.9 Z" /></svg>;
  if (kind === 'new') return <svg aria-hidden="true" viewBox="0 0 100 100" fill="currentColor" className="size-5 shrink-0"><path d="M 41 18 Q 41 50 75 50 Q 41 50 41 82 Q 41 50 7 50 Q 41 50 41 18 Z" /><path d="M 74 20 Q 74 33 87 33 Q 74 33 74 46 Q 74 33 61 33 Q 74 33 74 20 Z" /><path d="M 85 48 Q 85 56 93 56 Q 85 56 85 64 Q 85 56 77 56 Q 85 56 85 48 Z" /></svg>;
  const paths: Partial<Record<BadgeKind, ReactNode>> = {
    limited: <><path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9m10-18c0 5-5 5-5 9s5 4 5 9" /><path d="M9 7h6M9 17h6" /></>,
    fast: <path d="M12 22c4.3 0 7-3 7-7 0-3-1.5-5.5-4-7 .4 2-1 3.5-2 4-1-4-1.5-6-4-9 0 3-4 6-4 12 0 4 2.7 7 7 7Z" />,
    bestseller: <><path d="M7 3h10v8a5 5 0 0 1-10 0V3ZM7 5H4v3a4 4 0 0 0 4 4m9-7h3v3a4 4 0 0 1-4 4M12 16v3m-4 2h8" /></>,
    trending: <><path d="m3 17 6-6 4 4 8-8M15 7h6v6" /></>,
    onlyLeft: <><path d="M3 9 12 4l9 5v10l-9 5-9-5V9Zm0 0 9 5 9-5m-9 5v9" /><path d="M9 3v6" /></>,
    out: <><path d="M3 9 12 4l9 5v10l-9 5-9-5V9Zm0 0 9 5 9-5m-9 5v9M5 5l14 14" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0">{paths[kind]}</svg>;
}

export function ProductStatusBadge({ kind, children, className = '' }: { kind: BadgeKind; children: ReactNode; className?: string }) {
  return <span className={`inline-flex h-8 max-w-full items-center gap-1.5 rounded-full px-3 text-xs font-semibold leading-4 ${appearance[kind]} ${className}`}><BadgeIcon kind={kind} /><span className="truncate">{children}</span></span>;
}

export function getProductBadges(product: { stockQuantity: number; priceCents: number; compareAtPriceCents?: number | null; signals?: ProductSignalData | null }) {
  const badges: Array<{ kind: BadgeKind; label: string }> = [];
  const threshold = product.signals?.limitedStockThreshold ?? 5;
  if (product.compareAtPriceCents && product.compareAtPriceCents > product.priceCents && product.priceCents > 0) {
    badges.push({ kind: 'discount', label: `${Math.round((1 - product.priceCents / product.compareAtPriceCents) * 100)}% off` });
  }
  if (product.stockQuantity <= 0) badges.push({ kind: 'out', label: 'Out of stock' });
  else if (product.stockQuantity <= threshold) {
    badges.push({ kind: 'onlyLeft', label: `Only ${product.stockQuantity} left` });
    badges.push({ kind: 'limited', label: 'Limited stock' });
  }
  if (product.signals?.bestseller) badges.push({ kind: 'bestseller', label: 'Bestseller' });
  if (product.signals?.sellingFast) badges.push({ kind: 'fast', label: 'Selling fast' });
  if (product.signals?.trending) badges.push({ kind: 'trending', label: 'Trending' });
  if (product.signals?.newArrival) badges.push({ kind: 'new', label: 'New arrival' });
  return badges;
}

export function ProductBadgeList({ badges, maxVisible = 2 }: { badges: ReturnType<typeof getProductBadges>; maxVisible?: number }) {
  const visible = badges.slice(0, maxVisible);
  const more = badges.slice(maxVisible);
  return <div className="flex min-w-0 flex-wrap items-center gap-1.5">{visible.map(({ kind, label }) => <ProductStatusBadge key={`${kind}-${label}`} kind={kind}>{label}</ProductStatusBadge>)}{more.length > 0 && <details className="relative text-xs"><summary className="cursor-pointer rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-600 focus-visible:outline-2 focus-visible:outline-blue-600">+{more.length} more</summary><div className="absolute left-0 top-full z-20 mt-1 flex min-w-36 flex-col gap-1 rounded-lg border border-slate-200 bg-white p-2 shadow-lg">{more.map(({ kind, label }) => <ProductStatusBadge key={`${kind}-${label}`} kind={kind}>{label}</ProductStatusBadge>)}</div></details>}</div>;
}
