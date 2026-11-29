import { cookies } from 'next/headers';
import { api, ApiError } from '@/lib/api';
import type { ReviewEligibilityResponse } from '@/lib/api-types';
import type { ReviewPurchaseProduct } from './review-eligibility-card';
import { ProductReviewsContent } from './product-reviews-content';

export async function ReviewsSection({ slug, average = 0, product, page = 1 }: { slug: string; average?: number; product: ReviewPurchaseProduct; page?: number }) {
  const cookieHeader = (await cookies()).toString();
  let reviews: Awaited<ReturnType<typeof api.listReviews>> | null = null;
  try { reviews = await api.listReviews(slug, page, 20); } catch { /* Product details remain available. */ }
  let eligibility: ReviewEligibilityResponse | null = null;
  let eligibilityUnavailable = false;
  try { eligibility = await api.reviewEligibility(slug, cookieHeader); }
  catch (error) { if (!(error instanceof ApiError && error.status === 401)) eligibilityUnavailable = true; }
  return <ProductReviewsContent product={product} average={average} reviews={reviews} eligibility={eligibility} eligibilityUnavailable={eligibilityUnavailable} page={page} />;
}
