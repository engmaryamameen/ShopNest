'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import { CART_ITEMS_MUTATION_KEY, CART_QUERY_KEY, useCart, useApplyPromotion, useRemovePromotion, type Cart } from '@/lib/use-cart';
import { formatPrice } from '@/lib/format-price';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { FulfillmentAvailability } from './fulfillment-availability';
import type { CheckoutContact, CheckoutFulfillment } from '@/lib/api-types';
import { DeliveryAddressDialog } from './delivery-address-dialog';
import { useCartFeedback } from '@/components/cart/cart-feedback-context';
import { CartAvailabilitySignals } from '@/components/cart/cart-availability-signals';
import { PhoneNumberField } from './phone-number-field';
import { CartItemMetadata } from '@/components/cart/cart-item-metadata';

function SummaryRow({ label, amount }: { label: string; amount: string }) {
  return <div className="flex items-baseline justify-between gap-4"><span>{label}</span><span className="shrink-0 tabular-nums">{amount}</span></div>;
}

const contactInputClass = 'mt-2 block h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base font-normal text-slate-900 outline-none transition-[border-color,box-shadow] hover:border-slate-400 focus-visible:border-[var(--shopnest-action)] focus-visible:ring-2 focus-visible:ring-sky-100';

export function CartView({ initialCart, initialContact, initialPostalCode = '' }: { initialCart: Cart; initialContact?: CheckoutContact; initialPostalCode?: string }) {
  const router = useRouter();
  const { openCart } = useCartFeedback();
  const queryClient = useQueryClient();
  const checkoutKey = useRef<string | null>(null);
  const checkoutInFlight = useRef(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [hasPendingCheckout, setHasPendingCheckout] = useState(false);
  const [isCheckingOut, startCheckoutTransition] = useTransition();
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoOpen, setPromoOpen] = useState(Boolean(initialCart.appliedPromotion));
  const [fulfillment, setFulfillment] = useState<{ fulfillment: CheckoutFulfillment; feeCents: number } | null>(null);
  const [contact, setContact] = useState<CheckoutContact>(initialContact ?? { name: '', email: '', phone: '', address: '' });
  const [addressOpen, setAddressOpen] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const draftKey = `shopnest-checkout-contact:${initialCart.userId ?? 'guest'}`;
  const cartQuery = useCart();
  const cart = cartQuery.data ?? initialCart;
  const cartUpdating = useIsMutating({ mutationKey: CART_ITEMS_MUTATION_KEY }) > 0;
  const applyPromotion = useApplyPromotion();
  const removePromotion = useRemovePromotion();
  const pricing = cart.pricing;
  const subtotal = pricing?.regularSubtotalCents ?? cart.items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
  const discountPreview = cart.appliedPromotion?.discountPreviewCents ?? 0;
  const total = (pricing?.totalCents ?? subtotal - discountPreview) + (fulfillment?.feeCents ?? 0);
  const busy = cartUpdating || cartQuery.isFetching || applyPromotion.isPending || removePromotion.isPending || isCheckingOut;

  useEffect(() => {
    setHasPendingCheckout(Boolean(sessionStorage.getItem('shopnest-checkout-key')));
  }, []);

  useEffect(() => {
    if (cart.appliedPromotion) setPromoOpen(true);
  }, [cart.appliedPromotion]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(draftKey) ?? (initialCart.userId ? sessionStorage.getItem('shopnest-checkout-contact:guest') : null);
      if (saved) {
        const draft: unknown = JSON.parse(saved);
        if (draft && typeof draft === 'object' && ['name', 'email', 'phone'].every(key => typeof (draft as Record<string, unknown>)[key] === 'string'))
          setContact(draft as CheckoutContact);
        if (initialCart.userId && !sessionStorage.getItem(draftKey)) sessionStorage.removeItem('shopnest-checkout-contact:guest');
      }
    } catch { /* Ignore an invalid or inaccessible draft. */ }
    setDraftReady(true);
  }, [draftKey, initialCart.userId]);

  useEffect(() => {
    if (!draftReady) return;
    try { sessionStorage.setItem(draftKey, JSON.stringify(contact)); } catch { /* The form still works without storage. */ }
  }, [contact, draftKey, draftReady]);

  function handleApplyPromo(event: React.FormEvent) {
    event.preventDefault();
    setPromoError(null);
    applyPromotion.mutate(promoCode, {
      onSuccess: () => setPromoCode(''),
      onError: (error) => setPromoError(error instanceof ApiError ? error.message : 'Could not apply that code. Please try again.'),
    });
  }

  function handleCheckout() {
    if (busy || checkoutInFlight.current) return;
    checkoutInFlight.current = true;
    setCheckoutError(null);
    startCheckoutTransition(async () => {
      try {
        // Retain the key on failure so retrying an uncertain response cannot create a duplicate order.
        checkoutKey.current ??= sessionStorage.getItem('shopnest-checkout-key') ?? crypto.randomUUID();
        sessionStorage.setItem('shopnest-checkout-key', checkoutKey.current);
        setHasPendingCheckout(true);
        const pending = sessionStorage.getItem('shopnest-checkout-request');
        const previous = pending ? JSON.parse(pending) as { guest: boolean; body: { idempotencyKey: string; fulfillment: CheckoutFulfillment; contact: CheckoutContact; expectedTotalCents: number } } : null;
        if (!previous && !fulfillment) throw new Error('Checkout details are unavailable.');
        const request = previous ?? { guest: !cart.userId, body: { idempotencyKey: checkoutKey.current, fulfillment: fulfillment!.fulfillment, expectedTotalCents: total, contact } };
        sessionStorage.setItem('shopnest-checkout-request', JSON.stringify(request));
        const order = request.guest ? await api.guestCheckout(request.body) : await api.checkout(request.body);
        sessionStorage.removeItem('shopnest-checkout-key');
        sessionStorage.removeItem('shopnest-checkout-request');
        sessionStorage.removeItem(draftKey);
        setHasPendingCheckout(false);
        await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
        router.push(`/orders/${order.id}`);
      } catch (error) {
        // A definitive decline means no payment was taken. All other failures
        // remain uncertain and must retain the original request and key.
        if (error instanceof ApiError && error.status === 402) {
          sessionStorage.removeItem('shopnest-checkout-key');
          sessionStorage.removeItem('shopnest-checkout-request');
          checkoutKey.current = null;
          setHasPendingCheckout(false);
        }
        setCheckoutError(error instanceof ApiError ? error.message : 'Checkout failed. Please try again.');
      } finally {
        checkoutInFlight.current = false;
      }
    });
  }

  if (!cart.items.length) return <div className="py-20 text-center"><h1 className="text-2xl font-bold text-slate-900">Your cart is empty</h1>{hasPendingCheckout ? <><p className="mt-2 text-sm text-slate-500">A previous checkout may have completed. Check its result before placing another order.</p><button type="button" onClick={handleCheckout} disabled={busy} className="mt-5 rounded-lg bg-[var(--shopnest-action)] px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{isCheckingOut ? 'Checking…' : 'Check previous order'}</button>{checkoutError && <p role="alert" className="mt-3 text-sm text-red-700">{checkoutError}</p>}</> : <p className="mt-2 text-sm text-slate-500">Add an item before continuing to checkout.</p>}<div><Link href="/shop" className="mt-5 inline-block font-semibold text-[var(--shopnest-action)]">Continue shopping</Link></div></div>;

  return <div className="pb-12 text-slate-900">
    {addressOpen && <DeliveryAddressDialog value={contact.address ?? ''} onSave={address => { setContact(current => ({ ...current, address })); setCheckoutError(null); }} onClose={() => setAddressOpen(false)} />}
    <button type="button" onClick={openCart} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[var(--shopnest-action)]"><span aria-hidden="true">←</span> Back to cart</button>
    <div className="mb-7 mt-5"><h1 className="text-3xl font-bold">Checkout</h1><p className="mt-2 text-sm leading-6 text-slate-500">Enter your details, choose delivery or pickup for each seller, then review your order.</p></div>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(420px,1.08fr)]">
      <div className="space-y-5">
        <section aria-labelledby="checkout-contact-title" className="rounded-2xl bg-slate-50/80 p-5 sm:p-6">
          <div className="flex items-start gap-3"><span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-[var(--shopnest-action)] ring-1 ring-slate-200">1</span><div><h2 id="checkout-contact-title" className="text-lg font-bold tracking-tight">Contact details</h2><p className="mt-1 text-sm leading-5 text-slate-600">For confirmation and fulfillment updates.</p></div></div>
          <form id="checkout-contact" onSubmit={event => { event.preventDefault(); if (!fulfillment) return; if (fulfillment.fulfillment.selections.some(s => s.method === 'DELIVERY') && !contact.address?.trim()) { setCheckoutError('Add a delivery address before placing your order.'); setAddressOpen(true); return; } handleCheckout(); }} className="mt-5 grid gap-x-4 gap-y-4 md:grid-cols-2">
            <label className="block min-w-0 text-sm font-semibold text-slate-800">Full name<input required maxLength={120} type="text" autoComplete="name" placeholder="Enter your full name" value={contact.name} onChange={event => setContact(current => ({ ...current, name: event.target.value }))} className={contactInputClass} /></label>
            <label className="block min-w-0 text-sm font-semibold text-slate-800">Email address<input required maxLength={254} type="email" autoComplete="email" placeholder="you@example.com" value={contact.email} onChange={event => setContact(current => ({ ...current, email: event.target.value }))} className={contactInputClass} /></label>
            <PhoneNumberField value={contact.phone} onChange={phone => setContact(current => ({ ...current, phone }))} inputClassName={contactInputClass} className="md:col-span-2" />
          </form>
        </section>
        <FulfillmentAvailability cartVersion={`${cart.id}:${cart.updatedAt}`} initialPostalCode={initialPostalCode} onChange={setFulfillment} />
        {fulfillment?.fulfillment.selections.some(selection => selection.method === 'DELIVERY') && <section aria-labelledby="checkout-address-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 id="checkout-address-title" className="text-lg font-bold">Delivery address</h2><p className="mt-1 text-sm leading-6 text-slate-500">This address will be shared with the sellers delivering your items.</p>{contact.address && <p className="mt-4 text-sm text-slate-700">{contact.address}</p>}<button type="button" onClick={() => setAddressOpen(true)} className="mt-4 min-h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-[var(--shopnest-action)] transition-colors hover:border-[var(--shopnest-action)] hover:bg-sky-50">{contact.address ? 'Edit delivery address' : 'Add delivery address'}</button></section>}
        <section aria-labelledby="checkout-payment-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 id="checkout-payment-title" className="text-lg font-bold">Payment</h2><p className="mt-3 text-sm leading-6 text-slate-600">Payment is currently unavailable. Please try again later.</p></section>
      </div>
      <aside className="space-y-5">
        <section aria-labelledby="checkout-items-title" className="rounded-2xl bg-slate-50/80 p-5 sm:p-6">
          <div className="flex items-end justify-between gap-4"><div><h2 id="checkout-items-title" className="text-lg font-bold">Your items</h2><p className="mt-1 text-sm text-slate-500">{cart.items.length} {cart.items.length === 1 ? 'product' : 'products'} in your cart</p></div><button type="button" onClick={openCart} className="text-sm font-semibold text-[var(--shopnest-action)] hover:underline">Review cart</button></div>
          <ul className="mt-4 divide-y divide-slate-200/70 border-t border-slate-200/70">{cart.items.map(item => <li key={item.id} className="flex items-start gap-3 py-4">
            <Link href={`/products/${item.product.slug}`} aria-label={`View ${item.product.name}`} className="relative block size-16 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-slate-200/70">{item.product.imageUrl && <Image src={item.product.imageUrl} alt="" fill sizes="64px" className="object-contain p-1" unoptimized={!isFirstPartyImageUrl(item.product.imageUrl)} />}</Link>
            <div className="min-w-0 flex-1"><Link href={`/products/${item.product.slug}`} className="line-clamp-2 text-sm font-bold leading-5 hover:text-[var(--shopnest-action)]">{item.product.name}</Link><CartItemMetadata vendorName={item.vendor.name} verified={item.vendor.verified} brandName={item.product.brand?.name} />{item.variantLabel && <p className="mt-1 text-xs text-slate-500">{item.variantLabel}</p>}<CartAvailabilitySignals item={item} compact /><p className="mt-2 text-xs font-medium text-slate-600">Qty: {item.quantity}</p></div>
            <span className="shrink-0 text-sm font-bold tabular-nums">{formatPrice(item.lineTotalCents ?? item.priceCents * item.quantity)}</span>
          </li>)}</ul>
        </section>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <button type="button" aria-expanded={promoOpen} aria-controls="checkout-promo-panel" onClick={() => setPromoOpen(open => !open)} className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-semibold text-slate-700 outline-none transition-colors hover:text-[var(--shopnest-action)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--shopnest-action)] sm:px-6">
            {cart.appliedPromotion ? 'Discount code applied' : 'Have a discount code?'}
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={`size-4 transition-transform duration-200 ${promoOpen ? 'rotate-180' : ''}`}><path d="m6 8 4 4 4-4" /></svg>
          </button>
          <div id="checkout-promo-panel" className={`grid transition-[grid-template-rows] duration-200 ease-out ${promoOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><div className="min-h-0 overflow-hidden">
            <div className="border-t border-slate-100 px-5 pb-5 pt-4 sm:px-6">
              {cart.appliedPromotion ? <div className="flex items-center justify-between gap-3 text-sm"><span className="text-emerald-700">{cart.appliedPromotion.code} applied</span><button type="button" onClick={() => { setPromoError(null); removePromotion.mutate(undefined, { onError: error => setPromoError(error instanceof ApiError ? error.message : 'Could not remove that code. Please try again.') }); }} disabled={busy} className="font-semibold text-[var(--shopnest-action)] disabled:opacity-50">Remove</button></div> : <form onSubmit={handleApplyPromo} className="flex gap-2"><label htmlFor="checkout-promo" className="sr-only">Discount code</label><input id="checkout-promo" value={promoCode} onChange={event => setPromoCode(event.target.value)} placeholder="Enter a code" className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm outline-none transition-[border-color,box-shadow] hover:border-slate-400 focus:border-[var(--shopnest-action)] focus:ring-2 focus:ring-sky-100" /><button type="submit" disabled={busy || !promoCode.trim()} className="rounded-lg border border-slate-300 px-4 text-sm font-semibold text-[var(--shopnest-action)] transition-colors hover:border-[var(--shopnest-action)] disabled:opacity-50">Apply</button></form>}
              {promoError && <p role="alert" className="mt-2 text-sm text-red-700">{promoError}</p>}
            </div>
          </div></div>
        </section>
        <section aria-labelledby="checkout-summary-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 id="checkout-summary-title" className="text-lg font-bold">Order summary</h2>
          <div className="mt-5 space-y-3 text-sm text-slate-600"><SummaryRow label="Subtotal" amount={formatPrice(subtotal)} />{pricing && <><SummaryRow label="Direct discounts" amount={`−${formatPrice(pricing.directDiscountCents)}`} /><SummaryRow label="Automatic promotions" amount={`−${formatPrice(pricing.automaticDiscountCents)}`} /><SummaryRow label="Discount code" amount={`−${formatPrice(pricing.couponDiscountCents)}`} /><SummaryRow label="Tax added" amount={formatPrice(pricing.addedTaxCents ?? pricing.taxCents)} />{!!pricing.includedTaxCents && <SummaryRow label="Tax already included" amount={formatPrice(pricing.includedTaxCents)} />}<SummaryRow label="Shipping" amount={fulfillment ? formatPrice(fulfillment.feeCents) : 'Choose fulfillment'} /></>}{!pricing && discountPreview > 0 && <SummaryRow label="Discount" amount={`−${formatPrice(discountPreview)}`} />}</div>
          <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-100 pt-4 font-bold"><span>Order total</span><span className="text-xl tabular-nums">{formatPrice(total)}</span></div>
          {checkoutError && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{checkoutError}</div>}
          {hasPendingCheckout && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Your previous checkout may have completed. Check its result first; changes made on this page will not be included in that attempt.</p>}
          {hasPendingCheckout ? <button type="button" onClick={handleCheckout} disabled={busy} className="mt-5 min-h-12 w-full rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60">{isCheckingOut ? 'Checking…' : 'Check previous order'}</button> : <button type="submit" form="checkout-contact" disabled={busy || !fulfillment} className="mt-5 min-h-12 w-full rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60">{isCheckingOut ? 'Placing order…' : 'Place order'}</button>}
          <p className="mt-3 text-center text-xs leading-5 text-slate-500">Payments are simulated. Amounts are in USD.</p>
        </section>
      </aside>
    </div>
  </div>;
}
