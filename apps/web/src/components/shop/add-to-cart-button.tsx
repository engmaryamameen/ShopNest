'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { ProductCartControl } from '@/components/product/product-cart-control';
import { useCartOfferActions } from '@/lib/use-cart-offer-actions';

interface AddToCartButtonProps {
  name: string;
  offerId: string | null;
  stockQuantity: number;
  imageUrl?: string | null;
  vendorName?: string | null;
  purchaseLayout?: boolean;
  productPath?: string;
}

export function AddToCartButton({ name, offerId, stockQuantity, imageUrl, vendorName, purchaseLayout = false, productPath }: AddToCartButtonProps) {
  const pathname = usePathname();
  const cart = useCartOfferActions({ offerId, stockQuantity, returnTo: productPath ?? pathname, preview: { name, imageUrl, vendorName } });
  const [quantity, setQuantity] = useState(1);
  if (purchaseLayout && !cart.cartQuantity) {
    const maximum = Math.max(1, Math.min(stockQuantity, cart.maxQuantity || stockQuantity));
    const selected = Math.min(quantity, maximum);
    return <div className="flex w-full min-w-0 items-center gap-3">
      <div role="group" aria-label={`Quantity for ${name}`} className="flex h-12 shrink-0 items-center rounded-xl border border-slate-200 bg-white">
        <button type="button" aria-label="Decrease quantity" disabled={selected <= 1 || cart.cartPending} onClick={() => setQuantity(value => Math.max(1, value - 1))} className="grid size-11 place-items-center text-xl text-[var(--shopnest-action)] transition-colors hover:text-sky-900 disabled:text-slate-300">−</button>
        <output aria-label="Selected quantity" className="min-w-5 text-center text-sm font-bold tabular-nums">{selected}</output>
        <button type="button" aria-label="Increase quantity" disabled={selected >= maximum || cart.cartPending} onClick={() => setQuantity(value => Math.min(maximum, value + 1))} className="grid size-11 place-items-center text-xl text-[var(--shopnest-action)] transition-colors hover:text-sky-900 disabled:text-slate-300">+</button>
      </div>
      <button type="button" aria-label={`Add ${name} to cart`} disabled={!offerId || stockQuantity < 1 || cart.cartPending || cart.cartLoading} onClick={() => void cart.setCartQuantity(selected)} className="min-h-12 min-w-0 flex-1 rounded-xl bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500">{cart.cartLoading ? 'Checking cart…' : stockQuantity < 1 ? 'Unavailable' : 'Add to Cart'}</button>
    </div>;
  }
  return (
    <div className={`@container/card w-full ${purchaseLayout ? 'max-w-[320px]' : ''}`}>
      <ProductCartControl name={name} unavailable={!offerId || stockQuantity < 1} {...cart} />
    </div>
  );
}
