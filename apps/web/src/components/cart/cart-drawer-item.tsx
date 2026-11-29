'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useIsMutating } from '@tanstack/react-query';
import { ProductCartControl } from '@/components/product/product-cart-control';
import { ApiError } from '@/lib/api';
import type { CartItem, PriceQuote } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { cartItemMutationFilter, useRemoveCartItem, useUpsertCartItem } from '@/lib/use-cart';
import { CartAvailabilitySignals } from './cart-availability-signals';
import { SellerVerificationBadge } from '@/components/product/seller-verification-badge';

export function CartDrawerItem({ item, maxPerProduct, quote, onNavigate }: { item: CartItem; maxPerProduct: number; quote?: NonNullable<PriceQuote['lines']>[number]; onNavigate: () => void }) {
  const upsert = useUpsertCartItem();
  const remove = useRemoveCartItem();
  const pending = useIsMutating(cartItemMutationFilter(item.vendorOfferId)) > 0;
  const [error, setError] = useState('');
  const max = item.offerStatus === 'ACTIVE' ? Math.max(0, Math.min(maxPerProduct, item.stockQuantity)) : 0;
  const regularBase = (quote?.regularUnitPriceCents ?? 0) * item.quantity;
  const regularTotal = regularBase + (quote?.priceIncludesTax ? 0 : Math.round(regularBase * (quote?.taxRateBps ?? 0) / 10000));
  const productDiscount = Math.max(0, (quote?.directDiscountCents ?? 0) + (quote?.automaticDiscountCents ?? 0));
  const percentOff = regularBase > 0 ? Math.round(productDiscount * 100 / regularBase) : 0;
  const currentTotal = item.lineTotalCents ?? item.priceCents * item.quantity;
  async function change(quantity: number) {
    if (pending || quantity < 1 || quantity > max) return;
    setError('');
    try { await upsert.mutateAsync({ vendorOfferId: item.vendorOfferId, quantity, suppressFeedback: true }); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not update this item. Please try again.'); }
  }
  async function removeItem() {
    if (pending) return;
    setError('');
    try { await remove.mutateAsync(item.vendorOfferId); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not remove this item. Please try again.'); }
  }
  return (
    <li className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4">
      <div className="grid grid-cols-[80px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-x-4">
        <div className="relative size-20 overflow-hidden rounded-lg border border-slate-100 bg-white sm:size-24">
          {item.product.imageUrl && (
            <Image src={item.product.imageUrl} alt="" fill sizes="96px" className="object-contain p-1" unoptimized={!isFirstPartyImageUrl(item.product.imageUrl)} />
          )}
        </div>
        <div className="min-w-0">
          <Link href={`/products/${item.product.slug}`} onClick={onNavigate} className="line-clamp-2 text-sm font-bold leading-5 text-slate-900 hover:text-[var(--shopnest-action)]">{item.product.name}</Link>
          <p className="mt-1 flex min-w-0 items-center gap-1 text-xs text-slate-500"><span className="truncate">Sold by {item.vendor.name}</span>{item.vendor.verified && <SellerVerificationBadge />}</p>
          {item.variantLabel && <p className="mt-1 text-xs text-slate-500">{item.variantLabel}</p>}
          <CartAvailabilitySignals item={item} compact />
          {(item.offerStatus !== 'ACTIVE' || item.stockQuantity < 1) && <p className="mt-1 text-xs font-semibold text-red-700">Currently unavailable</p>}
        </div>
        <div className="col-span-2 mt-3 flex min-w-0 items-center gap-2 sm:col-span-1 sm:col-start-2">
          <div className="relative min-w-0 flex-1" aria-busy={pending}>
            <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums ${pending ? 'invisible' : ''}`}>
              <span className="font-bold">{formatPrice(currentTotal)}</span>
              {productDiscount > 0 && regularTotal > currentTotal && <span className="text-xs text-slate-400 line-through"><span className="sr-only">Original price </span>{formatPrice(regularTotal)}</span>}
              {percentOff > 0 && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-[var(--shopnest-action)]">{percentOff}% off</span>}
            </div>
            {pending && <span aria-label="Updating price" className="absolute left-0 top-1 h-4 w-16 rounded bg-slate-100" />}
          </div>
          <div className="@container/card w-[144px] shrink-0 sm:w-[152px]">
            <ProductCartControl name={item.product.name} cartQuantity={item.quantity} maxQuantity={max} cartPending={pending} unavailable={max < 1 || item.offerStatus !== 'ACTIVE'} addToCart={() => {}} setCartQuantity={(quantity) => void change(quantity)} removeFromCart={() => void removeItem()} />
          </div>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </li>
  );
}
