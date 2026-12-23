import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { ProductDetailResponse } from '@/lib/api-types';
import { ReviewsSection } from '@/components/product/reviews-section';
import { ProductGallery } from '@/components/product/product-gallery';
import { ProductHeroDetails } from '@/components/product/product-hero-details';
import { ProductDetailSections } from '@/components/product/product-detail-sections';
import { ProductRecommendations } from '@/components/product/product-recommendations';
export default async function ProductPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams?: Promise<{ reviewsPage?: string }> }) {
  const { slug } = await params;
  const requestedPage = Number((await searchParams)?.reviewsPage ?? 1);
  const reviewsPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  let product: ProductDetailResponse;
  try {
    product = await api.getProduct(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  return (
    <div className="mx-auto max-w-full">
      <nav aria-label="Breadcrumb" className="mb-6 text-xs font-medium leading-relaxed text-[#8f8f8f] sm:mb-8 sm:text-sm">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li><Link href="/" className="hover:text-[var(--shopnest-action)] hover:underline">Home</Link></li>
          <li aria-hidden="true" className="text-slate-400">›</li>
          <li><Link href="/shop" className="hover:text-[var(--shopnest-action)] hover:underline">Shop</Link></li>
          {product.category && <><li aria-hidden="true" className="text-slate-400">›</li><li><Link href={`/shop?category=${encodeURIComponent(product.category.slug)}`} className="hover:text-[var(--shopnest-action)] hover:underline">{product.category.name}</Link></li></>}
          <li aria-hidden="true" className="text-slate-400">›</li>
          <li aria-current="page" className="break-words text-[#292929]">{product.name}</li>
        </ol>
      </nav>
      <div className="grid items-start gap-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
        <ProductGallery name={product.name} images={product.images} product={product} />
        <div className="min-w-0 md:py-1">
          <ProductHeroDetails product={product} />
          <ProductDetailSections product={product} reviews={<ReviewsSection slug={slug} average={product.ratingAverage} product={product} page={reviewsPage} />} />
        </div>
      </div>
      <ProductRecommendations slug={slug} />
    </div>
  );
}
