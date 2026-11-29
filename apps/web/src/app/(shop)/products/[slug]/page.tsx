import Link from 'next/link';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { ProductDetailResponse } from '@/lib/api-types';
import { ReviewsSection } from '@/components/product/reviews-section';
import { ProductGallery } from '@/components/product/product-gallery';
import { ProductHeroDetails } from '@/components/product/product-hero-details';
import { ProductDetailSections } from '@/components/product/product-detail-sections';
import { StorefrontProductCard } from '@/components/product/storefront-product-card';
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
  const recommendations = await api.getProductRecommendations(slug).catch(() => ({ related: [], sameVendor: [] }));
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
      {recommendations.related.length > 0 && <section aria-labelledby="related-products-heading" className="mt-16 border-t border-slate-200 pt-8"><h2 id="related-products-heading" className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-slate-950">Related items</h2><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{recommendations.related.slice(0, 4).map(item => <StorefrontProductCard key={item.id} product={item} />)}</div></section>}
      {recommendations.sameVendor.length > 0 && <section aria-labelledby="same-vendor-products-heading" className="mt-12 border-t border-slate-200 pt-8"><h2 id="same-vendor-products-heading" className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-slate-950">More from {product.offers[0]?.vendor.name ?? 'this seller'}</h2><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{recommendations.sameVendor.slice(0, 4).map(item => <StorefrontProductCard key={item.id} product={item} />)}</div></section>}
    </div>
  );
}
