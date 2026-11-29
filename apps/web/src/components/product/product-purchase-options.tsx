'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ProductDetailResponse } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';
import { AddToCartButton } from '@/components/shop/add-to-cart-button';
import { getProductBadges, ProductActivityBadge, ProductBadgeList, ProductStatusBadge } from './product-status-badge';
export function ProductPurchaseOptions({ product, id = 'purchase-options' }: { product: ProductDetailResponse; id?: string }) {
  const live = useQuery({ queryKey: ['product-preview', product.slug], queryFn: () => api.getProduct(product.slug), initialData: product, staleTime: 20000, refetchInterval: 20000, refetchOnWindowFocus: true });
  const current = live.data ?? product;
  const [variant, setVariant] = useState(product.variants?.length ? '' : null);
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const offers = current.offers
    .filter((o) => !current.variants?.length || o.variantId === variant)
    .sort(
      (a, b) =>
        Number(b.stockQuantity > 0) - Number(a.stockQuantity > 0) || a.priceCents - b.priceCents,
    );
  const best = offers.find(offer => offer.id === selectedOfferId) ?? offers[0];
  const currentPrice = best?.priceCents ?? current.priceCents;
  const discount = best?.compareAtPriceCents && best.compareAtPriceCents > currentPrice
    ? Math.round((1 - currentPrice / best.compareAtPriceCents) * 100) : 0;
  const stockQuantity = best?.stockQuantity ?? 0;
  const stockIsLimited = !!best && stockQuantity > 0 && stockQuantity <= (current.signals?.limitedStockThreshold ?? 5);
  const badges = best ? getProductBadges({ stockQuantity, priceCents: currentPrice, compareAtPriceCents: best.compareAtPriceCents, signals: current.signals }).filter(badge => badge.kind !== 'discount' && badge.kind !== 'limited' && badge.kind !== 'onlyLeft') : [];
  return (
    <div id={id} className="my-6 scroll-mt-32 space-y-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <p className="font-[family-name:var(--font-jakarta)] text-[32px] font-bold tracking-tight tabular-nums text-slate-950">
          {!!current.variants?.length && !variant && <span className="mr-2 text-sm font-medium text-slate-500">From</span>}
          {formatPrice(currentPrice)}
        </p>
        {!!discount && <><span className="text-base text-slate-400 line-through tabular-nums">{formatPrice(best!.compareAtPriceCents!)}</span><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#1D5DF6]">{discount}% OFF</span></>}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2 lg:flex-nowrap">
        {best && <span className="inline-flex h-8 min-w-0 max-w-[230px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4 shrink-0 text-[#1D5DF6]"><path d="M12 2 20 5v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3Z" /><path d="m8 12 2.5 2.5L16 9" /></svg><span className="truncate">Sold by {best.vendor.name}</span></span>}
        {!!badges.length && <ProductBadgeList badges={badges} maxVisible={1} />}
        {!!current.signals?.cartCount && <ProductActivityBadge count={current.signals.cartCount} highDemand={current.signals.highDemand} />}
      </div>
      {stockIsLimited && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-100 bg-amber-50/70 px-3.5 py-3 text-sm text-amber-950"><ProductStatusBadge kind="limited">Limited stock</ProductStatusBadge><span className="font-semibold tabular-nums">Only {stockQuantity} left in stock</span></div>}
      <div className="flex flex-wrap items-center gap-2.5 text-sm">
        {best && best.stockQuantity <= 0 && <ProductStatusBadge kind="out">Out of stock</ProductStatusBadge>}
      </div>
      <div className="w-full max-w-[520px]">
          {!!current.variants?.length && !variant ? (
            <button disabled aria-label={`Choose a variant for ${current.name}`} className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-500">
              Select a variant
            </button>
          ) : (
            <AddToCartButton
              name={current.name}
              key={best?.id ?? 'none'}
              offerId={best?.id ?? null}
              stockQuantity={best?.stockQuantity ?? 0}
              imageUrl={current.imageUrl}
              vendorName={best?.vendor.name}
              purchaseLayout
            />
          )}
      </div>
      {!!current.variants?.length && (
        <label className="block text-sm font-medium">
          Choose a variant
          <select
            aria-label="Product variant"
            className="mt-1 block w-full rounded-lg border border-gray-200 bg-white p-2"
            value={variant ?? ''}
            onChange={(e) => setVariant(e.target.value)}
          >
            <option value="">Select a variant</option>
            {current.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {offers.length > 1 && <label className="block text-sm font-medium text-slate-700">Seller<select aria-label="Choose seller" value={best?.id ?? ''} onChange={event => setSelectedOfferId(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">{offers.map(offer => <option key={offer.id} value={offer.id}>{offer.vendor.name} · {formatPrice(offer.priceCents)} · {offer.stockQuantity > 0 ? 'Available' : 'Out of stock'}</option>)}</select></label>}
      {!best && <p className="text-sm text-gray-500">
        {current.variants?.length
            ? 'Choose a variant to see availability.'
            : 'Currently unavailable'}
      </p>}
    </div>
  );
}
