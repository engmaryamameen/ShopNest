'use client';
import { useState } from 'react';
import type { ProductDetailResponse } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';
import { AddToCartButton } from '@/components/shop/add-to-cart-button';
export function ProductPurchaseOptions({ product }: { product: ProductDetailResponse }) {
  const [variant, setVariant] = useState(product.variants?.length ? '' : null);
  const offers = product.offers
    .filter((o) => !product.variants?.length || o.variantId === variant)
    .sort(
      (a, b) =>
        Number(b.stockQuantity > 0) - Number(a.stockQuantity > 0) || a.priceCents - b.priceCents,
    );
  const best = offers[0];
  const currentPrice = best?.priceCents ?? product.priceCents;
  const discount = best?.compareAtPriceCents && best.compareAtPriceCents > currentPrice
    ? Math.round((1 - currentPrice / best.compareAtPriceCents) * 100) : 0;
  return (
    <div id="purchase-options" className="my-6 scroll-mt-32 space-y-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <p className="font-[family-name:var(--font-jakarta)] text-[32px] font-bold tracking-tight tabular-nums text-slate-950">
          {!!product.variants?.length && !variant && <span className="mr-2 text-sm font-medium text-slate-500">From</span>}
          {formatPrice(currentPrice)}
        </p>
        {!!discount && <><span className="text-base text-slate-400 line-through tabular-nums">{formatPrice(best!.compareAtPriceCents!)}</span><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#1D5DF6]">{discount}% OFF</span></>}
      </div>
      <div className="flex flex-wrap items-center gap-2.5 text-sm">
        {best && best.stockQuantity > 0 && <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-50 motion-reduce:animate-none" /><span className="relative inline-flex size-2 rounded-full bg-emerald-500" /></span>In Stock · {best.stockQuantity} available</span>}
        {best && <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-medium text-slate-700"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4 text-[#1D5DF6]"><path d="M12 2 20 5v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3Z" /><path d="m8 12 2.5 2.5L16 9" /></svg>Sold by {best.vendor.name}</span>}
      </div>
      <div className="w-full max-w-[520px]">
          {!!product.variants?.length && !variant ? (
            <button disabled className="w-full rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-500">
              Select a variant
            </button>
          ) : (
            <AddToCartButton
              name={product.name}
              key={best?.id ?? 'none'}
              offerId={best?.id ?? null}
              stockQuantity={best?.stockQuantity ?? 0}
              imageUrl={product.imageUrl}
              vendorName={best?.vendor.name}
              purchaseLayout
            />
          )}
      </div>
      {!!product.variants?.length && (
        <label className="block text-sm font-medium">
          Choose a variant
          <select
            aria-label="Product variant"
            className="mt-1 block w-full rounded-lg border border-gray-200 bg-white p-2"
            value={variant ?? ''}
            onChange={(e) => setVariant(e.target.value)}
          >
            <option value="">Select a variant</option>
            {product.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {!best && <p className="text-sm text-gray-500">
        {product.variants?.length
            ? 'Choose a variant to see availability.'
            : 'Currently unavailable'}
      </p>}
    </div>
  );
}
