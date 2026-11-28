import Link from 'next/link';
import type { Metadata } from 'next';
import { CheckIcon, ArrowRightIcon } from '@/assets/icons';
import { ProductStarIcon } from '@/components/ui/icons/product-icons';
import {
  StorefrontPage,
  StorefrontDataError,
  StorefrontEmptyState,
  StorefrontPagination,
} from '@/components/shop/storefront-page';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { api } from '@/lib/api';
import { storefrontPage } from '@/lib/storefront-pagination';

export const metadata: Metadata = { title: 'Customer reviews · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = storefrontPage((await searchParams).page);
  const data = await api.storefrontReviews(page, 12).catch(() => null);
  return (
    <StorefrontPage
      title="Customer reviews"
      description="Read what customers have shared about their purchases. Reviews come from delivered orders."
      information
    >
      {!data ? (
        <StorefrontDataError href="/reviews" subject="customer reviews" />
      ) : (
        <>
          {data.total > 0 && (
            <div className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#f3f9fb] px-6 py-5">
              <div className="flex items-center gap-4">
                <ProductStarIcon className="size-7 text-amber-500" />
                <div>
                  <p className="text-2xl font-semibold text-slate-900">
                    {data.averageRating.toFixed(1)}{' '}
                    <span className="text-sm font-normal text-slate-500">out of 5</span>
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {data.total.toLocaleString('en-US')} published review
                    {data.total === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
              <Link
                href="/orders"
                className={`inline-flex min-h-10 items-center gap-2 rounded text-sm font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
              >
                Review a purchase
                <ArrowRightIcon className="size-4" />
              </Link>
            </div>
          )}
          {data.items.length === 0 ? (
            <StorefrontEmptyState
              title={page > 1 ? 'No reviews on this page' : 'The first review could be yours'}
              description={
                page > 1
                  ? 'Return to the latest customer reviews.'
                  : 'Once you’ve received a purchase, you can share your experience from the product page.'
              }
              href={page > 1 ? '/reviews' : '/shop'}
              action={page > 1 ? 'Latest reviews' : 'Explore products'}
            />
          ) : (
            <div className="grid gap-x-10 sm:grid-cols-2">
              {data.items.map((review) => (
                <article key={review.id} className="border-b border-slate-100 py-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div aria-label={`${review.rating} out of 5 stars`} className="flex gap-0.5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <ProductStarIcon
                          key={i}
                          className={`size-4 ${i < review.rating ? 'text-amber-500' : 'text-slate-200'}`}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <CheckIcon className="size-3.5 text-emerald-600" />
                      Verified purchase
                    </span>
                  </div>
                  {review.title && (
                    <h2 className="mt-4 text-base font-semibold text-slate-900">{review.title}</h2>
                  )}
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                    {review.body}
                  </p>
                  <Link
                    href={`/products/${encodeURIComponent(review.productSlug)}#reviews`}
                    className={`mt-5 inline-block rounded text-sm font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
                  >
                    {review.productName}
                  </Link>
                  <time dateTime={review.createdAt} className="mt-2 block text-xs text-slate-400">
                    {new Date(review.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </time>
                </article>
              ))}
            </div>
          )}
          <StorefrontPagination
            href="/reviews"
            page={data.page}
            limit={data.limit}
            total={data.total}
          />
        </>
      )}
    </StorefrontPage>
  );
}
