'use client';

import { useEffect, useRef, useState } from 'react';
import { useIsMutating } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { CartDrawerRecommendations } from '@/components/cart/cart-drawer-recommendations';
import { ProductCartControl } from '@/components/product/product-cart-control';
import { ApiError } from '@/lib/api';
import type { CartItem, PriceQuote } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { CART_ITEMS_MUTATION_KEY, cartItemMutationFilter, useCart, useRemoveCartItem, useUpsertCartItem, type Cart } from '@/lib/use-cart';
import { CartAvailabilitySignals } from '@/components/cart/cart-availability-signals';
import { CartItemMetadata } from '@/components/cart/cart-item-metadata';

function ShoppingCartItem({ item, maxPerProduct, quote }: { item: CartItem; maxPerProduct: number; quote?: NonNullable<PriceQuote['lines']>[number] }) {
  const update = useUpsertCartItem();
  const remove = useRemoveCartItem();
  const pending = useIsMutating(cartItemMutationFilter(item.vendorOfferId)) > 0;
  const [error, setError] = useState('');
  const max = item.offerStatus === 'ACTIVE' ? Math.max(0, Math.min(maxPerProduct, item.stockQuantity)) : 0;
  const regularBase = (quote?.regularUnitPriceCents ?? 0) * item.quantity;
  const regularTotal = regularBase + (quote?.priceIncludesTax ? 0 : Math.round(regularBase * (quote?.taxRateBps ?? 0) / 10000));
  const discount = Math.max(0, (quote?.directDiscountCents ?? 0) + (quote?.automaticDiscountCents ?? 0));
  const percent = regularBase > 0 ? Math.round(discount * 100 / regularBase) : 0;
  const total = item.lineTotalCents ?? item.priceCents * item.quantity;

  async function change(quantity: number) {
    if (pending || quantity < 1 || quantity > max) return;
    setError('');
    try { await update.mutateAsync({ vendorOfferId: item.vendorOfferId, quantity, suppressFeedback: true }); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Could not update this item. Please try again.'); }
  }
  async function removeItem() {
    if (pending) return;
    setError('');
    try { await remove.mutateAsync(item.vendorOfferId); }
    catch (err) { setError(err instanceof ApiError ? err.message : 'Could not remove this item. Please try again.'); }
  }

  return <li className="border-t border-slate-200 py-5 sm:py-6">
    <div className="flex gap-4 sm:gap-6">
      <Link href={`/products/${item.product.slug}`} className="relative block size-24 shrink-0 overflow-hidden rounded-lg bg-white sm:size-36">
        {item.product.imageUrl && <Image src={item.product.imageUrl} alt="" fill sizes="144px" className="object-contain" unoptimized={!isFirstPartyImageUrl(item.product.imageUrl)} />}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <Link href={`/products/${item.product.slug}`} className="text-base font-bold leading-6 text-slate-900 hover:text-[var(--shopnest-action)]">{item.product.name}</Link>
            <CartItemMetadata vendorName={item.vendor.name} verified={item.vendor.verified} brandName={item.product.brand?.name} categoryName={item.product.category?.name} className="text-sm" />
            {item.variantLabel && <p className="mt-1 text-sm text-slate-600">{item.variantLabel}</p>}
            <CartAvailabilitySignals item={item} />
          </div>
          <div className="relative shrink-0 sm:w-36 sm:text-right" aria-busy={pending}>
            <div className={pending ? "invisible" : undefined}><span className="text-lg font-bold tabular-nums text-slate-900">{formatPrice(total)}</span>{discount > 0 && regularTotal > total && <p className="mt-1 text-sm text-slate-500"><span className="sr-only">Original price </span><span className="line-through">{formatPrice(regularTotal)}</span>{percent > 0 && <span className="ml-2 font-semibold text-[var(--shopnest-action)]">{percent}% off</span>}</p>}</div>
            {pending && <span aria-label="Updating price" className="absolute left-0 top-1 h-5 w-20 rounded bg-slate-100 sm:left-auto sm:right-0" />}
          </div>
        </div>
        <div className="@container/card mt-4 w-40"><ProductCartControl name={item.product.name} cartQuantity={item.quantity} maxQuantity={max} cartPending={pending} unavailable={max < 1} addToCart={() => {}} setCartQuantity={(quantity) => void change(quantity)} removeFromCart={() => void removeItem()} /></div>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      </div>
    </div>
  </li>;
}

export function ShoppingCartView({ initialCart }: { initialCart: Cart }) {
  const query = useCart();
  const cart = query.data ?? initialCart;
  const updating = useIsMutating({ mutationKey: CART_ITEMS_MUTATION_KEY }) > 0;
  const busy = updating || query.isFetching;
  const confirmedCart = useRef(initialCart);
  useEffect(() => {
    if (!busy) confirmedCart.current = cart;
  }, [busy, cart]);
  const summary = busy ? confirmedCart.current : cart;
  const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const summaryCount = summary.items.reduce((sum, item) => sum + item.quantity, 0);
  const total = summary.pricing?.totalCents ?? summary.items.reduce((sum, item) => sum + (item.lineTotalCents ?? item.priceCents * item.quantity), 0);
  const savings = summary.pricing ? summary.pricing.directDiscountCents + summary.pricing.automaticDiscountCents + summary.pricing.couponDiscountCents : 0;

  if (!cart.items.length) return <div className="py-20 text-center"><h1 className="text-2xl font-bold text-slate-900">Your cart is empty</h1><p className="mt-2 text-slate-500">Find something you love and add it to your cart.</p><Link href="/shop" className="mt-5 inline-block font-semibold text-[var(--shopnest-action)]">Continue shopping</Link></div>;

  return <div className="pb-12">
    <h1 className="mb-6 text-3xl font-bold text-slate-900">Shopping cart</h1>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
      <section aria-label="Cart items" className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 sm:px-6">
        <div className="flex justify-between gap-4 py-4 text-sm text-slate-500"><span>{count} {count === 1 ? 'item' : 'items'}</span><span>Price</span></div>
        <ul>{cart.items.map(item => <ShoppingCartItem key={item.id} item={item} maxPerProduct={cart.maxQuantityPerProduct ?? 10} quote={cart.pricing?.lines?.find(line => line.id === item.vendorOfferId)} />)}</ul>
      </section>
      <aside className="space-y-5 lg:sticky lg:top-24">
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
          <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-600" aria-busy={busy}><span>Total ({summaryCount} {summaryCount === 1 ? 'item' : 'items'})</span><span className="text-xl font-bold tabular-nums text-slate-900">{formatPrice(total)}</span></div>
          {savings > 0 && <p className="mt-3 text-sm font-semibold text-emerald-700">Discounts applied: {formatPrice(savings)} before tax</p>}
          <Link href="/checkout" aria-disabled={updating || undefined} onClick={updating ? event => event.preventDefault() : undefined} className={`mt-5 flex min-h-12 items-center justify-center rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-sky-800 ${updating ? 'pointer-events-none opacity-60' : ''}`}>Proceed to checkout</Link>
          <p className="mt-3 text-xs leading-5 text-slate-500">Review your order and final pricing before placing it.</p>
        </div>
        <CartDrawerRecommendations cartProductIds={cart.items.map(item => item.product.id)} onNavigate={() => {}} />
      </aside>
    </div>
  </div>;
}
