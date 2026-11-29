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
import type { AddressResponse, CheckoutContact, CheckoutFulfillment } from '@/lib/api-types';
import { DeliveryAddressDialog } from './delivery-address-dialog';
import { useCartFeedback } from '@/components/cart/cart-feedback-context';
import { CartAvailabilitySignals } from '@/components/cart/cart-availability-signals';
import { PhoneNumberField } from './phone-number-field';
import { CartItemMetadata } from '@/components/cart/cart-item-metadata';

function SummaryRow({ label, amount }: { label: string; amount: string }) {
  return <div className="flex items-baseline justify-between gap-4"><span>{label}</span><span className="shrink-0 tabular-nums">{amount}</span></div>;
}

function EmptyCheckoutState({ pending, busy, error, onRecover }: { pending: boolean; busy: boolean; error: string | null; onRecover: () => void }) {
  return <section className="grid min-h-[calc(100dvh-8rem)] place-items-center px-4 py-12 text-center text-slate-900">
    <div className="w-full max-w-md">
      <div className="relative mx-auto grid size-28 place-items-center rounded-full bg-sky-50 text-[var(--shopnest-action)] ring-1 ring-sky-100">
        <span aria-hidden="true" className="absolute -right-1 top-2 grid size-8 place-items-center rounded-full bg-white text-amber-500 shadow-sm ring-1 ring-slate-100">
          <svg viewBox="0 0 24 24" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /><path d="m5.6 5.6 2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1" /></svg>
        </span>
        <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className="size-16" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 24h32l-3.5 25H20.5L17 24Z" fill="white" />
          <path d="M12 18h6l3.5 31h24" />
          <path d="M25 24a7 7 0 0 1 14 0" />
          <circle cx="25" cy="55" r="2.5" fill="currentColor" stroke="none" /><circle cx="43" cy="55" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      </div>
      <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-[var(--shopnest-action)]">Checkout</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{pending ? 'Let’s confirm your order' : 'Your cart is ready for something great'}</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-600">{pending ? 'Your previous checkout may have completed. Confirm its status before starting another order.' : 'Explore ShopNest, add the products you love, and return here when you’re ready to check out.'}</p>
      {pending ? <button type="button" onClick={onRecover} disabled={busy} className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--shopnest-action)] px-7 text-sm font-bold text-white shadow-sm transition-[background-color,transform,box-shadow] hover:-translate-y-0.5 hover:bg-sky-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60">{busy ? 'Checking your order…' : 'Check previous order'}</button> : <Link href="/shop" className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--shopnest-action)] px-7 text-sm font-bold text-white shadow-sm transition-[background-color,transform,box-shadow] hover:-translate-y-0.5 hover:bg-sky-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2">Browse products <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m7 4 6 6-6 6" /></svg></Link>}
      {error && <p role="alert" className="mx-auto mt-4 max-w-sm rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  </section>;
}

const contactInputClass = 'mt-2 block h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base font-normal text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-[#667085] focus-visible:ring-2 focus-visible:ring-[#667085]/20';

export function CartView({ initialCart, authenticatedUserId, initialContact, initialPostalCode = '', initialAddresses = [] }: { initialCart: Cart; authenticatedUserId?: string; initialContact?: CheckoutContact; initialPostalCode?: string; initialAddresses?: AddressResponse[] }) {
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
  const [promoOpen, setPromoOpen] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState(initialAddresses);
  const [deliveryPostalCode, setDeliveryPostalCode] = useState(initialPostalCode);
  const [fulfillment, setFulfillment] = useState<{ fulfillment: CheckoutFulfillment; feeCents: number } | null>(null);
  const [contact, setContact] = useState<CheckoutContact>(initialContact ?? { name: '', email: '', phone: '', address: '' });
  const [addressOpen, setAddressOpen] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const signedIn = Boolean(authenticatedUserId ?? initialCart.userId);
  const draftKey = `shopnest-checkout-contact:${authenticatedUserId ?? initialCart.userId ?? 'guest'}`;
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
      const saved = sessionStorage.getItem(draftKey) ?? (signedIn ? sessionStorage.getItem('shopnest-checkout-contact:guest') : null);
      if (saved) {
        const draft: unknown = JSON.parse(saved);
        if (draft && typeof draft === 'object' && ['name', 'email', 'phone'].every(key => typeof (draft as Record<string, unknown>)[key] === 'string')) {
          const stored = draft as CheckoutContact;
          setContact({
            name: stored.name.trim() || initialContact?.name || '',
            email: stored.email.trim() || initialContact?.email || '',
            phone: stored.phone.trim() || initialContact?.phone || '',
            address: stored.address?.trim() || initialContact?.address || '',
          });
        }
        if (signedIn && !sessionStorage.getItem(draftKey)) sessionStorage.removeItem('shopnest-checkout-contact:guest');
      }
    } catch { /* Ignore an invalid or inaccessible draft. */ }
    setDraftReady(true);
  }, [draftKey, initialContact, signedIn]);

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
        const request = previous ?? { guest: !signedIn, body: { idempotencyKey: checkoutKey.current, fulfillment: fulfillment!.fulfillment, expectedTotalCents: total, contact } };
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

  if (!cart.items.length) return <EmptyCheckoutState pending={hasPendingCheckout} busy={busy} error={checkoutError} onRecover={handleCheckout} />;

  return <div className="pb-12 text-slate-900">
    {addressOpen && <DeliveryAddressDialog value={contact.address ?? ''} addresses={savedAddresses} signedIn={signedIn} initialName={contact.name} initialPhone={contact.phone} onAddressCreated={address => setSavedAddresses(current => [...current, address])} onSave={(address, postalCode) => { setContact(current => ({ ...current, address })); setDeliveryPostalCode(postalCode); setCheckoutError(null); }} onClose={() => setAddressOpen(false)} />}
    <div className="mb-4">
      <button type="button" onClick={openCart} aria-label="Back to cart" title="Back to cart" className="grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-[color,border-color,background-color,transform,box-shadow] duration-200 hover:-translate-x-0.5 hover:border-[var(--shopnest-action)] hover:bg-sky-50 hover:text-[var(--shopnest-action)] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 active:translate-x-0">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
    </div>
    <div className="mb-7"><h1 className="text-3xl font-bold">Checkout</h1><p className="mt-2 text-sm leading-6 text-slate-500">Enter your details, choose delivery or pickup for each seller, then review your order.</p></div>
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(420px,1.08fr)]">
      <div className="space-y-5">
        <section aria-labelledby="checkout-contact-title" className="rounded-2xl bg-slate-50/80 p-5 sm:p-6">
          <div className="flex items-start gap-3"><span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-[var(--shopnest-action)] ring-1 ring-slate-200">1</span><div><h2 id="checkout-contact-title" className="text-lg font-bold tracking-tight">Contact details</h2><p className="mt-1 text-sm leading-5 text-slate-600">For confirmation and fulfillment updates.</p></div></div>
          <form id="checkout-contact" onSubmit={event => { event.preventDefault(); if (!fulfillment) return; if (fulfillment.fulfillment.selections.some(s => s.method === 'DELIVERY') && !contact.address?.trim()) { setCheckoutError('Add a delivery address before placing your order.'); setAddressOpen(true); return; } handleCheckout(); }} className="mt-5 grid gap-x-4 gap-y-4 md:grid-cols-2">
            <label className="block min-w-0 text-sm font-semibold text-slate-800">Full name<input required maxLength={120} type="text" autoComplete="name" placeholder="First and last name" value={contact.name} onChange={event => setContact(current => ({ ...current, name: event.target.value }))} className={contactInputClass} /></label>
            <label className="block min-w-0 text-sm font-semibold text-slate-800">Email address<input required maxLength={254} type="email" autoComplete="email" placeholder="name@example.com" value={contact.email} onChange={event => setContact(current => ({ ...current, email: event.target.value }))} className={contactInputClass} /></label>
            <PhoneNumberField value={contact.phone} onChange={phone => setContact(current => ({ ...current, phone }))} inputClassName={contactInputClass} className="md:col-span-2" />
          </form>
        </section>
        <FulfillmentAvailability cartVersion={`${cart.id}:${cart.updatedAt}`} initialPostalCode={deliveryPostalCode} hasDeliveryAddress={Boolean(contact.address)} onRequestDeliveryAddress={() => setAddressOpen(true)} onChange={setFulfillment} />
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
        <section className="overflow-hidden rounded-2xl bg-slate-50/80 p-5 sm:p-6">
          <button type="button" aria-expanded={promoOpen} aria-controls="checkout-promo-panel" onClick={() => setPromoOpen(open => !open)} className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-slate-800 outline-none transition-colors hover:text-[var(--shopnest-action)] focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2">
            <span className="flex items-center gap-2.5">

              {cart.appliedPromotion ? 'Discount code applied' : 'Have a discount code?'}
            </span>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`size-4 transition-transform duration-200 ${promoOpen ? 'rotate-180' : ''}`}><path d="m6 8 4 4 4-4" /></svg>
          </button>
          <div id="checkout-promo-panel" className={`grid transition-[grid-template-rows] duration-200 ease-out ${promoOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><div className="min-h-0 overflow-hidden">
            <div className="pt-4">
              {cart.appliedPromotion ? <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 text-sm"><span className="font-semibold text-emerald-700">{cart.appliedPromotion.code} applied</span><button type="button" onClick={() => { setPromoError(null); removePromotion.mutate(undefined, { onError: error => setPromoError(error instanceof ApiError ? error.message : 'Could not remove that code. Please try again.') }); }} disabled={busy} className="font-semibold text-[var(--shopnest-action)] transition-colors hover:text-sky-700 disabled:opacity-50">Remove</button></div> : <form onSubmit={handleApplyPromo} className="relative"><label htmlFor="checkout-promo" className="sr-only">Discount code</label><input id="checkout-promo" value={promoCode} onChange={event => setPromoCode(event.target.value)} placeholder="Enter discount code" className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 pr-24 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-400 focus:border-[#667085] focus:ring-2 focus:ring-[#667085]/20" /><button type="submit" disabled={busy || !promoCode.trim()} className="absolute inset-y-1.5 right-1.5 rounded-lg px-4 text-sm font-bold text-[var(--shopnest-action)] transition-colors hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent">Apply</button></form>}
              {promoError && <p role="alert" className="mt-2 text-sm text-red-700">{promoError}</p>}
            </div>
          </div></div>
        </section>
        <section aria-labelledby="checkout-summary-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 id="checkout-summary-title" className="text-lg font-bold">Order summary</h2>
          <div className="mt-5 space-y-3 text-sm text-slate-600"><SummaryRow label="Subtotal" amount={formatPrice(subtotal)} />{pricing && <>{pricing.directDiscountCents > 0 && <SummaryRow label="Direct discounts" amount={`−${formatPrice(pricing.directDiscountCents)}`} />}{pricing.automaticDiscountCents > 0 && <SummaryRow label="Automatic promotions" amount={`−${formatPrice(pricing.automaticDiscountCents)}`} />}{pricing.couponDiscountCents > 0 && <SummaryRow label="Discount code" amount={`−${formatPrice(pricing.couponDiscountCents)}`} />}{(pricing.addedTaxCents ?? pricing.taxCents) > 0 && <SummaryRow label="Tax added" amount={formatPrice(pricing.addedTaxCents ?? pricing.taxCents)} />}{!!pricing.includedTaxCents && <SummaryRow label="Tax already included" amount={formatPrice(pricing.includedTaxCents)} />}<SummaryRow label="Shipping" amount={fulfillment ? formatPrice(fulfillment.feeCents) : 'Choose fulfillment'} /></>}{!pricing && discountPreview > 0 && <SummaryRow label="Discount" amount={`−${formatPrice(discountPreview)}`} />}</div>
          <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-100 pt-4 font-bold"><span>Order total</span><span className="text-xl tabular-nums">{formatPrice(total)}</span></div>
          {checkoutError && <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{checkoutError}</div>}
          {hasPendingCheckout && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Your previous checkout may have completed. Check its result first; changes made on this page will not be included in that attempt.</p>}
          {hasPendingCheckout ? <button type="button" onClick={handleCheckout} disabled={busy} className="mt-5 min-h-12 w-full rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60">{isCheckingOut ? 'Checking…' : 'Check previous order'}</button> : <button type="submit" form="checkout-contact" disabled={busy || !fulfillment} className="mt-5 min-h-12 w-full rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-60">{isCheckingOut ? 'Placing order…' : 'Place order'}</button>}
        </section>
      </aside>
    </div>
  </div>;
}
