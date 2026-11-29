'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { CartIcon, CloseIcon } from '@/assets/icons';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import { ListSkeleton } from '@/components/ui/skeleton';
import { formatPrice } from '@/lib/format-price';
import { CART_ITEMS_MUTATION_KEY, useCart } from '@/lib/use-cart';
import { useIsMutating, useMutationState } from '@tanstack/react-query';
import type { CartItem } from '@/lib/api-types';
import { CartDrawerItem } from './cart-drawer-item';
import { CartDrawerRecommendations } from './cart-drawer-recommendations';
import { ProductPreviewImage } from '@/components/product/product-preview-image';
import type { CartFeedback } from './cart-feedback-context';

export function CartDrawer({ onClose, pendingFeedback }: { signedIn: boolean; onClose: () => void; pendingFeedback?: CartFeedback | null }) {
  const dialog = usePreviewDialog();
  const cart = useCart();
  const cartUpdating = useIsMutating({ mutationKey: CART_ITEMS_MUTATION_KEY }) > 0 || !!pendingFeedback;
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function close() {
    if (closing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onClose(); return; }
    setClosing(true);
    timer.current = setTimeout(onClose, 200);
  }
  const items = cart.data?.items ?? [];
  const removingItems = useMutationState({
    filters: { mutationKey: CART_ITEMS_MUTATION_KEY, status: 'pending' },
    select: mutation => typeof mutation.state.variables === 'string'
      ? (mutation.state.context as { previousItem?: CartItem } | undefined)?.previousItem
      : undefined,
  });
  const displayedItems = [...items, ...removingItems.filter((item): item is CartItem => !!item && !items.some(line => line.vendorOfferId === item.vendorOfferId))];
  const pendingPreview = pendingFeedback?.preview && !items.some(item => item.vendorOfferId === pendingFeedback.offerId) ? pendingFeedback.preview : null;
  const total = cart.data?.pricing?.totalCents;
  const pricing = cart.data?.pricing;
  const savings = pricing ? pricing.directDiscountCents + pricing.automaticDiscountCents + pricing.couponDiscountCents : 0;
  return <dialog ref={dialog} data-cart-dialog="drawer" data-closing={closing || undefined} aria-labelledby="cart-drawer-title" onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }} className={`fixed inset-y-0 right-0 left-auto m-0 h-[100dvh] max-h-none w-full max-w-[560px] overflow-hidden border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 ${closing ? 'motion-safe:animate-[cart-drawer-out_200ms_ease-in_both]' : 'motion-safe:animate-[cart-drawer-in_240ms_ease-out_both]'}`}>
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 id="cart-drawer-title" className="text-xl font-bold">Your cart</h2>{cart.data && <p className="mt-1 text-sm text-slate-500">{pendingPreview ? 'Updating cart…' : `${displayedItems.length} ${displayedItems.length === 1 ? 'item' : 'items'}`}</p>}</div><button type="button" onClick={close} autoFocus aria-label="Close cart" className="grid size-10 place-items-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]"><CloseIcon className="size-5" /></button></header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50/70 px-5 py-5 sm:px-6">
        {cart.isPending ? <ListSkeleton label="Loading cart" count={3} />
        : cart.isError ? <div role="alert" className="rounded-xl border border-slate-200 p-5 text-sm text-slate-600"><p>We couldn’t load your cart.</p><button type="button" onClick={() => void cart.refetch()} className="mt-3 font-semibold text-[var(--shopnest-action)]">Try again</button></div>
        : !cart.data ? <div className="flex h-full flex-col items-center justify-center text-center"><h3 className="text-lg font-bold">Your session has expired</h3><Link href="/login" onClick={onClose} className="mt-4 font-semibold text-[var(--shopnest-action)]">Sign in again</Link></div>
        : !displayedItems.length && !pendingPreview ? <div className="flex h-full flex-col items-center justify-center text-center"><span className="grid size-20 place-items-center rounded-full bg-sky-50"><CartIcon className="size-9 text-[var(--shopnest-action)]" /></span><h3 className="mt-5 text-lg font-bold">Your cart is empty</h3><p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">Explore products and add something you love.</p><button type="button" onClick={close} className="mt-5 rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:border-sky-500">Continue shopping</button></div>
        : <><ul className="space-y-3">{displayedItems.map((item) => <CartDrawerItem key={item.id} item={item} maxPerProduct={cart.data?.maxQuantityPerProduct ?? 10} quote={cart.data?.pricing?.lines?.find((line) => line.id === item.vendorOfferId)} onNavigate={onClose} />)}{pendingPreview && <li role="status" className="rounded-xl border border-slate-100 bg-white p-3 sm:p-4"><span className="sr-only">Adding product to cart</span><div className="flex gap-3"><div className="relative size-20 shrink-0 rounded-lg bg-white"><ProductPreviewImage src={pendingPreview.imageUrl ?? null} alt="" sizes="80px" /></div><div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-bold leading-5">{pendingPreview.name}</p>{pendingPreview.vendorName && <p className="mt-1 text-xs text-slate-500">Sold by {pendingPreview.vendorName}</p>}<div aria-hidden="true" className="mt-4 flex items-center justify-between gap-3"><span className="h-4 w-16 rounded bg-slate-100" /><span className="h-11 w-36 rounded-lg border border-slate-200 bg-slate-50" /></div></div></div></li>}</ul>{savings > 0 && <p className={`mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 ${cartUpdating || cart.isFetching ? "invisible" : ""}`}>Discounts applied: {formatPrice(savings)} before tax</p>}{!!items.length && <CartDrawerRecommendations cartProductIds={items.map((item) => item.product.id)} onNavigate={onClose} />}</>}
      </div>
      {(!!displayedItems.length || !!pendingPreview) && <footer className="border-t border-slate-100 bg-white px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-5 sm:px-6">{(total !== undefined || !!pendingPreview) && <div className="mb-2 flex items-center justify-between gap-4"><span className="text-sm font-semibold text-slate-600">Cart total</span><span className="text-lg font-bold">{cartUpdating || cart.isFetching ? <span aria-label="Updating cart total" className="inline-block h-5 w-20 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" /> : total !== undefined ? formatPrice(total) : '—'}</span></div>}<p className="mb-4 text-xs leading-5 text-slate-500">Review your order before placing it.</p><Link href="/checkout" aria-disabled={cartUpdating || undefined} onClick={(event) => { if (cartUpdating) event.preventDefault(); else onClose(); }} className={`flex min-h-12 w-full items-center justify-center rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] ${cartUpdating ? 'pointer-events-none opacity-60' : ''}`}>Proceed to checkout</Link><button type="button" onClick={close} className="mt-2 min-h-10 w-full text-sm font-semibold text-slate-600 hover:text-[var(--shopnest-action)]">Continue shopping</button></footer>}
    </div>
  </dialog>;
}
