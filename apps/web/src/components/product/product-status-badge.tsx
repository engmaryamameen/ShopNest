import type { ReactNode } from 'react';
import { ProductBasketIcon } from './product-basket-icon';

export type ProductSignalData = {
  cartCount: number;
  highDemand?: boolean;
  limitedStockThreshold: number;
  soldCount: number;
  recentSoldCount: number;
  previousSoldCount: number;
  newArrival: boolean;
  sellingFast: boolean;
  bestseller: boolean;
  trending: boolean;
};

export type BadgeKind = 'discount' | 'new' | 'limited' | 'fast' | 'bestseller' | 'trending' | 'onlyLeft' | 'out' | 'carts';

const appearance: Record<BadgeKind, string> = {
  discount: 'bg-rose-600 text-white',
  new: 'bg-emerald-50 text-emerald-800',
  limited: 'bg-amber-50 text-amber-900',
  fast: 'bg-red-50 text-red-800',
  bestseller: 'bg-violet-50 text-violet-800',
  trending: 'bg-sky-50 text-sky-800',
  onlyLeft: 'bg-orange-50 text-orange-800',
  out: 'bg-slate-100 text-slate-600',
  carts: 'bg-blue-50 text-blue-800',
};

function BadgeIcon({ kind }: { kind: BadgeKind }) {
  const paths: Record<BadgeKind, ReactNode> = {
    discount: <><circle cx="12" cy="12" r="9" /><path d="m8 16 8-8M9 9h.01M15 15h.01" /></>,
    new: <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3ZM19 17l.7 1.3L21 19l-1.3.7L19 21l-.7-1.3L17 19l1.3-.7L19 17Z" /></>,
    limited: <><path d="M6 3h12M6 21h12M7 3c0 5 5 5 5 9s-5 4-5 9m10-18c0 5-5 5-5 9s5 4 5 9" /><path d="M9 7h6M9 17h6" /></>,
    fast: <path d="M12 22c4.3 0 7-3 7-7 0-3-1.5-5.5-4-7 .4 2-1 3.5-2 4-1-4-1.5-6-4-9 0 3-4 6-4 12 0 4 2.7 7 7 7Z" />,
    bestseller: <><path d="M7 3h10v8a5 5 0 0 1-10 0V3ZM7 5H4v3a4 4 0 0 0 4 4m9-7h3v3a4 4 0 0 1-4 4M12 16v3m-4 2h8" /></>,
    trending: <><path d="m3 17 6-6 4 4 8-8M15 7h6v6" /></>,
    onlyLeft: <><path d="M3 9 12 4l9 5v10l-9 5-9-5V9Zm0 0 9 5 9-5m-9 5v9" /><path d="M9 3v6" /></>,
    out: <><path d="M3 9 12 4l9 5v10l-9 5-9-5V9Zm0 0 9 5 9-5m-9 5v9M5 5l14 14" /></>,
    carts: <><path d="M4 8h16l-1.5 12h-13L4 8Zm4 0V6a4 4 0 0 1 8 0v2" /></>,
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

export function ProductActivityBadge({ count, highDemand }: { count: number; highDemand?: boolean }) {
  if (!count) return null;
  const detail = `${count.toLocaleString('en-US')} ${count === 1 ? 'shopper has' : 'shoppers have'} this product in a cart right now.`;
  return <span title={detail} aria-label={detail} className={`inline-flex h-8 max-w-full items-center gap-1.5 rounded-full px-3 text-xs font-semibold leading-4 ${highDemand ? 'bg-red-50 text-red-700' : 'bg-sky-50 text-sky-800'}`}>
    <ProductBasketIcon className="size-4 shrink-0" />{`In ${count.toLocaleString('en-US')} ${count === 1 ? "shopper’s cart" : "shoppers’ carts"}`}
  </span>;
}
