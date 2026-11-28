'use client';

import Link from 'next/link';
import { ProductStarIcon } from '@/components/ui/icons/product-icons';
import type { StorefrontReviewPageResponse } from '@/lib/api-types';
import { useUserStore } from '@/store/user.store';
import styles from './customer-reviews.module.css';

type Review = StorefrontReviewPageResponse['items'][number];

function ReviewCard({ review, duplicate }: { review: Review; duplicate: boolean }) {
  return (
    <article aria-hidden={duplicate || undefined} className={`${styles.card} flex shrink-0 flex-col rounded-xl border border-slate-200 bg-white p-5 transition-[background-color,border-color,box-shadow,transform] duration-300 ease-out hover:-translate-y-1 hover:border-sky-200 hover:bg-[#eaf6fc] hover:shadow-[0_8px_15px_rgba(0,80,125,0.14)] focus-within:-translate-y-1 focus-within:border-sky-200 focus-within:bg-[#eaf6fc] focus-within:shadow-[0_8px_15px_rgba(0,80,125,0.14)] motion-reduce:transform-none motion-reduce:transition-none`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-lg bg-sky-100 text-base font-bold text-[var(--shopnest-action)]">C</span>
        <span className="text-lg font-bold text-slate-800">Customer</span>
        <span aria-label={`${review.rating} out of 5 stars`} className="flex gap-0.5">{Array.from({ length: 5 }, (_, i) => <ProductStarIcon key={i} className={`size-[17px] ${i < review.rating ? 'text-amber-500' : 'text-slate-200'}`} />)}</span>
      </div>
      <p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words text-base leading-[23px] text-slate-700">{review.body}</p>
      <p className="mt-auto truncate pt-3 text-sm text-slate-500">Sold by <span className="font-semibold text-[var(--shopnest-action)]">{review.vendorName}</span></p>
    </article>
  );
}

function ReviewRow({ reviews, reverse }: { reviews: Review[]; reverse?: boolean }) {
  const repeats = Math.ceil(6 / reviews.length);
  return (
    <div className={styles.row} tabIndex={0} aria-label={reverse ? 'More customer reviews' : 'Customer reviews'}>
      <div className={`${styles.track} ${reverse ? styles.reverse : ''}`}>
        {[0, 1].map((group) => (
          <div key={group} className={`${styles.group} ${group ? styles.copy : ''}`}>
            {Array.from({ length: repeats }, (_, copy) => reviews.map((review) => (
              <div key={`${copy}-${review.id}`} className={copy ? styles.copy : undefined}>
                <ReviewCard review={review} duplicate={group > 0 || copy > 0} />
              </div>
            )))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CustomerReviews({ reviews, initialAuthenticated = false }: { reviews: Review[]; initialAuthenticated?: boolean }) {
  const user = useUserStore((state) => state.user);
  if (!reviews.length) return null;
  const first = reviews.filter((_, index) => index % 2 === 0);
  const second = reviews.filter((_, index) => index % 2 === 1);
  return (
    <section aria-labelledby="customer-reviews-heading" className="mx-auto w-full max-w-[1376px] font-lato">
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="customer-reviews-heading" className="text-2xl font-bold leading-tight text-[var(--shopnest-action)] sm:text-[32px]">Our Happy Customers</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">Don’t just take our word for it – see how our products and services have delighted customers across the globe, one experience at a time.</p>
      </div>
      <div className="mt-7 sm:mt-8">
        <ReviewRow reviews={first} />
        {second.length > 0 && <ReviewRow reviews={second} reverse />}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Link href={user || initialAuthenticated ? '/reviews' : '/register'} className="inline-flex min-h-12 min-w-[170px] items-center justify-center rounded-full bg-[var(--shopnest-action)] px-8 text-base font-bold text-white hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">{user || initialAuthenticated ? 'View all reviews' : 'Get started'}</Link>
      </div>
    </section>
  );
}
