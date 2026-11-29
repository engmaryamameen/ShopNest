import Link from 'next/link';
import { ReviewEligibilityCard, type ReviewPurchaseProduct } from './review-eligibility-card';
import { cookies } from 'next/headers';
import { api, ApiError } from '@/lib/api';
import type { ReviewEligibilityResponse } from '@/lib/api-types';

export async function ReviewsSection({ slug, average, product, page = 1 }: { slug: string; average: number; product: ReviewPurchaseProduct; page?: number }) {
  const cookieHeader = (await cookies()).toString();
  let reviews: Awaited<ReturnType<typeof api.listReviews>> | null = null;
  try {
    reviews = await api.listReviews(slug, page, 20);
  } catch {
    // Keep the product page usable if the reviews service is unavailable.
  }
  let eligibility: ReviewEligibilityResponse | null = null;
  let eligibilityUnavailable = false;
  try {
    eligibility = await api.reviewEligibility(slug, cookieHeader);
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 401)) eligibilityUnavailable = true;
  }

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="mt-14 scroll-mt-[220px] border-t border-gray-200 pt-8">
      <h2 id="reviews-heading" className="text-2xl font-bold text-gray-900">Ratings &amp; reviews</h2>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
        {reviews?.total ? <><span aria-hidden="true" className="text-3xl text-amber-500">★</span><span className="text-3xl font-bold text-gray-900">{average.toFixed(1)}</span></> : reviews && <span aria-hidden="true" className="text-2xl tracking-wide text-slate-400">☆☆☆☆☆</span>}
        <span className="text-sm text-slate-500">{!reviews ? 'Reviews are temporarily unavailable' : reviews.total ? `Based on ${reviews.total.toLocaleString('en-US')} ${reviews.total === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}</span>
      </div>
      <ReviewEligibilityCard product={product} eligibility={eligibility} unavailable={eligibilityUnavailable} />
      {reviews && (reviews.items.length === 0 ? <p className="mt-6 text-sm text-slate-500">{reviews.total ? 'There are no reviews on this page.' : 'Be the first to review this product.'}</p> : <div className="mt-5 space-y-4">
        {reviews.items.map(review => <article key={review.id} className="rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">✓</span><div><p className="text-sm font-semibold text-slate-900">Verified buyer</p><p className="text-xs text-slate-500"><time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString()}</time></p></div></div>
          <div className="mt-3 text-lg tracking-wide text-amber-500" aria-label={`${review.rating} out of 5 stars`}><span aria-hidden="true">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></div>
          {review.title && <h3 className="mt-2 font-semibold text-slate-900">{review.title}</h3>}
          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{review.body}</p>
        </article>)}
      </div>)}
      {reviews && reviews.total > 20 && <nav aria-label="Review pages" className="mt-5 flex items-center gap-4 text-sm font-semibold text-[var(--shopnest-action)]">
        {page > 1 && <Link href={`?reviewsPage=${page - 1}#reviews`}>Previous reviews</Link>}
        <span className="font-normal text-slate-500">Page {page} of {Math.ceil(reviews.total / 20)}</span>
        {page * 20 < reviews.total && <Link href={`?reviewsPage=${page + 1}#reviews`}>Next reviews</Link>}
      </nav>}
    </section>
  );
}
