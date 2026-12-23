'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ProductDetailResponse } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';
import { AddToCartButton } from '@/components/shop/add-to-cart-button';
import { ProductStatusBadge } from './product-status-badge';
import { SellerVerificationBadge } from './seller-verification-badge';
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
        {best && <span className="inline-flex h-8 min-w-0 max-w-[230px] items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-semibold leading-4 text-slate-700">{best.vendor.verified && <SellerVerificationBadge />}<span className="truncate">Sold by {best.vendor.name}</span></span>}
      </div>
      {!!current.signals?.cartCount && <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600" aria-label="Product activity">
        <span>{current.signals.cartCount.toLocaleString('en-US')} in {current.signals.cartCount === 1 ? 'cart' : 'carts'}</span>
      </p>}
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
              productPath={`/products/${current.slug}`}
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
