'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCartOfferActions } from '@/lib/use-cart-offer-actions';
import { useCart } from '@/lib/use-cart';
import { useUserStore } from '@/store/user.store';
import { formatPrice } from '@/lib/format-price';
import type { ProductDetailResponse, ReviewEligibilityResponse } from '@/lib/api-types';
import { WriteReviewForm } from './write-review-form';
import styles from './review-purchase-banner.module.css';

export type ReviewPurchaseProduct = Pick<ProductDetailResponse, 'id' | 'name' | 'slug' | 'imageUrl' | 'offers' | 'variants'>;

function StatusIcon({ status, inCart }: { status?: ReviewEligibilityResponse['status']; inCart: boolean }) {
  if (!status || (status === 'not_purchased' && !inCart)) return <svg aria-hidden="true" viewBox="0 0 256 256" fill="none" className="size-7"><path d="M40 100H216L197.5 212C195.6 223.5 185.7 232 174 232H82C70.3 232 60.4 223.5 58.5 212L40 100Z" fill="#1D5DF6" /><rect x="26" y="74" width="204" height="28" rx="14" fill="#45A2FF" /><path d="M100 26L68 88M156 26L188 88" stroke="#1D5DF6" strokeWidth="18" strokeLinecap="round" /><path d="M84 134L91 196M128 134V196M172 134L165 196" stroke="#45A2FF" strokeWidth="14" strokeLinecap="round" /></svg>;
  if (status === 'not_purchased' && inCart) return <svg aria-hidden="true" viewBox="0 0 256 256" fill="none" className="size-7"><path d="M44 84H188L198 208C199 220.5 189 231 176.5 231H55.5C43 231 33 220.5 34 208L44 84Z" fill="#1D5DF6" /><path d="M84 84V62C84 43.2 99.2 28 118 28H114C132.8 28 148 43.2 148 62V84" stroke="#45A2FF" strokeWidth="18" strokeLinecap="round" /><rect x="74" y="116" width="56" height="14" rx="7" fill="#45A2FF" /><circle cx="192" cy="188" r="46" fill="#45A2FF" stroke="#FFF" strokeWidth="10" /><path d="M172 188L185 201L213 173" stroke="#FFF" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  if (status === 'eligible') return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 14v-2.42l5.88-5.88c.2-.2.51-.2.71 0l1.71 1.71c.2.2.2.51 0 .71L8.42 14H6zm11-3.5L14.5 8l1.5-1.5c.2-.2.51-.2.71 0l1.29 1.29c.2.2.2.51 0 .71L17 10.5z" fill="#336ef3" /></svg>;
  if (status === 'awaiting_delivery') return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6"><path d="M20 8h-3V4H4c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zM6 18.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm11.5-10h2.25L22 11.75V13h-4.5V8.5zm.5 10c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" fill="#e5a800" /></svg>;
  const path = status === 'reviewed' ? <><path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9Z" /><path d="m9 12 2 2 4-4" /></>
    : inCart ? <><path d="M3 4h2l2 10h10l3-7H6" /><circle cx="9" cy="19" r="1" /><circle cx="17" cy="19" r="1" /></>
    : <><path d="M5 8h14l-1 12H6L5 8ZM8 8l4-5 4 5" /><path d="M9 12v4m6-4v4" /></>;
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-6">{path}</svg>;
}

export function ReviewEligibilityCard({ product, eligibility, unavailable = false }: { product: ReviewPurchaseProduct; eligibility: ReviewEligibilityResponse | null; unavailable?: boolean }) {
  const [formOpen, setFormOpen] = useState(false);
  const pathname = usePathname();
  const hasVariants = !!product.variants?.length;
  const offer = [...product.offers].sort((a, b) => Number(b.stockQuantity > 0) - Number(a.stockQuantity > 0) || a.priceCents - b.priceCents)[0];
  const action = useCartOfferActions({ offerId: offer?.id, stockQuantity: offer?.stockQuantity ?? 0, returnTo: pathname, preview: { name: product.name, imageUrl: product.imageUrl, vendorName: offer?.vendor.name } });
  const cart = useCart();
  const userId = useUserStore(state => state.user?.id);
  const ownerMatches = cart.data && (userId ? cart.data.userId === userId : !cart.data.userId);
  const matches = ownerMatches && !action.cartLoading ? cart.data!.items.filter(item => item.product?.id === product.id) : [];
  const inCart = matches.length > 0 || action.cartQuantity > 0;
  const price = inCart ? (matches.length === 1 ? matches[0].priceCents : undefined) : (!hasVariants && offer?.stockQuantity ? offer.priceCents : undefined);
  const labelPrice = price === undefined ? '' : ` · ${formatPrice(price)}`;
  const button = 'inline-flex min-h-11 w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#1D5DF6] px-3 py-2 text-center text-sm font-bold text-white transition-colors hover:bg-[#164bd0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D5DF6] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500';
  let headline: string;
  let subtext: string;
  let control: React.ReactNode;
  let badge: React.ReactNode;

  if (unavailable) {
    headline = 'Review status unavailable';
    subtext = 'We couldn’t check your purchase history. Please refresh and try again.';
  } else if (!eligibility) {
    headline = 'Sign in to review or purchase';
    subtext = 'Check your purchase history by signing in. You can also buy this product as a guest.';
    control = <Link className={button} href={`/login?returnTo=${encodeURIComponent(`/products/${product.slug}#reviews`)}`}>Sign In</Link>;
  } else if (eligibility.status === 'reviewed') {
    headline = 'Thanks for sharing your honest review';
    subtext = eligibility.reviewStatus === 'PUBLISHED' ? 'Your verified review has been published. To keep reviews authentic, submissions cannot be edited once posted.' : 'Your review has been submitted. Submissions cannot be edited once posted.';
    control = <span className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-sm font-semibold text-emerald-800">Verified Review · Final</span>;
  } else if (eligibility.status === 'awaiting_delivery') {
    headline = eligibility.fulfillmentStatus === 'SHIPPED' ? 'Your order is on the way' : eligibility.fulfillmentStatus === 'READY_FOR_PICKUP' ? 'Your order is ready for pickup' : 'Your order is in progress';
    subtext = 'Reviews unlock automatically as soon as your order is delivered or collected.';
    badge = <span className={styles.transitBadge}>{eligibility.fulfillmentStatus === 'SHIPPED' ? 'In Transit' : eligibility.fulfillmentStatus === 'READY_FOR_PICKUP' ? 'Ready for pickup' : 'Order in progress'}</span>;
    control = <Link className={`${button} border border-[#1D5DF6] bg-white text-[#1D5DF6] hover:bg-blue-50`} href={eligibility.orderId ? `/orders/${eligibility.orderId}` : '/orders'}>Track Order</Link>;
  } else if (eligibility.status === 'eligible' && eligibility.orderItemId) {
    headline = 'How was your purchase?';
    badge = <span className={styles.eligibleBadge}>Delivered · Ready to review</span>;
    subtext = 'Your order has arrived! Share your honest experience to help other shoppers.';
    control = <button type="button" className={button} aria-expanded={formOpen} aria-controls="review-purchase-form" onClick={() => setFormOpen(open => !open)}>Write a Review</button>;
  } else if (cart.isError || action.cartLoading) {
    headline = 'Checking your cart';
    subtext = cart.isError ? 'Your cart is unavailable. Please try again.' : 'Please wait while we check your cart.';
    control = cart.isError ? <button className={button} type="button" onClick={() => void cart.refetch()}>Try again</button> : <button className={button} type="button" disabled>Loading…</button>;
  } else if (inCart) {
    headline = 'This item is in your cart';
    subtext = 'Complete your checkout to unlock reviews after your order is delivered.';
    control = <Link className={button} href="/checkout">Complete Checkout</Link>;
  } else {
    headline = 'Verified buyer reviews only';
    subtext = 'Purchase this product to share your rating and review once it arrives.';
    control = hasVariants ? <a className={button} href="#purchase-options">Choose options</a> : <button className={button} type="button" disabled={!offer || offer.stockQuantity < 1 || action.cartPending} onClick={action.addToCart}>{!offer || offer.stockQuantity < 1 ? 'Unavailable' : `Add to Cart${labelPrice}`}</button>;
  }

  return <div className={styles.root}><div className={`${styles.banner} ${eligibility?.status === 'eligible' ? styles.eligible : ''}`}>
    <div className={styles.message}><span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full border border-sky-100 bg-white text-[var(--shopnest-action)]"><span className={`grid size-11 place-items-center rounded-full ${eligibility?.status === 'awaiting_delivery' ? 'bg-amber-100' : 'bg-sky-100'}`}><StatusIcon status={eligibility?.status} inCart={!!inCart} /></span></span><div className="min-w-0"><p className="text-base font-bold leading-6 text-slate-900">{headline}</p><p className="text-sm leading-5 text-slate-600">{subtext}</p></div></div>
    {control && <div className={styles.actions}>{badge}<div className={styles.action}>{control}</div></div>}
  </div>{formOpen && eligibility?.status === 'eligible' && eligibility.orderItemId && <div id="review-purchase-form" className="mt-4"><WriteReviewForm slug={product.slug} orderItemId={eligibility.orderItemId} /></div>}</div>;
}
