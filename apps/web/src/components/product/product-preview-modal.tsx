'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CloseIcon } from '@/assets/icons';
import { api, ApiError } from '@/lib/api';
import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';
import { ProductGallery } from './product-gallery';
import { ProductHeroDetails } from './product-hero-details';
import { ProductDetailSections, getProductDetailNavigation } from './product-detail-sections';
import { ProductSectionNav } from './product-section-nav';
import { ProductReviewsContent } from './product-reviews-content';
import { ProductCard } from './product-card';
import { AddToCartButton } from '@/components/shop/add-to-cart-button';
import { useProductPreview } from './use-product-preview';
import { usePreviewDialog } from './use-preview-dialog';
import type { ProductCardData } from './product.types';

export function ProductPreviewModal({ product, onClose }: { product: ProductCardData; onClose: () => void }) {
  const dialog = usePreviewDialog();
  const [activeProduct, setActiveProduct] = useState(product);
  const scrollRoot = useRef<HTMLDivElement>(null);
  const preview = useProductPreview(activeProduct);
  const reviews = useQuery({ queryKey: ['product-preview-reviews', activeProduct.slug], queryFn: () => api.listReviews(activeProduct.slug, 1, 20), enabled: !!preview.data, staleTime: 30000 });
  const recommendations = useQuery({ queryKey: ['product-recommendations', activeProduct.slug], queryFn: () => api.getProductRecommendations(activeProduct.slug), enabled: !!preview.data, staleTime: 30000 });
  const eligibility = useQuery({ queryKey: ['product-preview-eligibility', activeProduct.slug], queryFn: async () => {
    try { return await api.reviewEligibility(activeProduct.slug); }
    catch (error) { if (error instanceof ApiError && error.status === 401) return null; throw error; }
  }, enabled: !!preview.data, staleTime: 30000, retry: false });
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  const close = () => {
    if (closing) return;
    setClosing(true);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose();
    else closeTimer.current = setTimeout(onClose, 220);
  };
  const detail = preview.data;
  const chooseProduct = (next: ProductCardData) => { setActiveProduct(next); scrollRoot.current?.scrollTo({ top: 0, behavior: 'auto' }); };
  return <dialog ref={dialog} data-range-dialog data-closing={closing || undefined} aria-label={`Preview ${detail?.name ?? activeProduct.name}`} aria-modal="true"
    onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}
    onAnimationEnd={event => { if (event.target === event.currentTarget && closing) { if (closeTimer.current) clearTimeout(closeTimer.current); onClose(); } }}
    className={`fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_24px)] max-w-6xl overflow-hidden rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 ${closing ? 'motion-safe:animate-[range-dialog-out_180ms_ease-in_both]' : 'motion-safe:animate-[range-dialog-in_180ms_ease-out_both]'}`}>
    <div className="flex max-h-[92dvh] min-h-0 flex-col">
      <header className="z-20 shrink-0 border-b border-slate-200 bg-white px-5 pt-3 sm:px-7 lg:px-8">
        <div className="flex items-center justify-between gap-4 pb-2">
          <div className="min-w-0"><p className="text-xs font-medium text-slate-500">Product details{detail?.category?.name ? ` · ${detail.category.name}` : ''}</p><p className="mt-0.5 line-clamp-2 font-[family-name:var(--font-jakarta)] text-sm font-bold leading-5 text-slate-900 sm:truncate sm:text-base">{detail?.name ?? activeProduct.name}</p></div>
          <button type="button" onClick={close} aria-label="Close product preview" className="grid size-10 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]"><CloseIcon className="size-5" /></button>
        </div>
        {detail && <ProductSectionNav scrollContainerId="preview-scroll" sections={getProductDetailNavigation(detail, 'preview-')} />}
      </header>
      <div id="preview-scroll" ref={scrollRoot} className="min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-7 lg:p-8">
      {preview.isPending ? <SkeletonStatus label="Loading product details" className="grid gap-7 md:grid-cols-2"><Skeleton className="aspect-square rounded-xl" /><div className="space-y-4"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-9 w-full" /><Skeleton className="h-9 w-4/5" /><Skeleton className="h-5 w-1/2" /><Skeleton className="h-12 w-full" /></div></SkeletonStatus> : preview.isError || !detail ? <div role="alert" className="py-12 text-center text-sm text-slate-600"><p>Product details couldn’t be loaded.</p><button type="button" className="mt-3 font-semibold text-[var(--shopnest-action)] underline" onClick={() => void preview.refetch()}>Try again</button></div> : <>
        <div className="grid items-start gap-7 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-10">
          <ProductGallery key={detail.id} images={detail.images} name={detail.name} compact />
          <div className="min-w-0"><ProductHeroDetails key={detail.id} product={detail} titleLevel={2} />
            <ProductDetailSections product={detail} prefix="preview-" scrollContainerId="preview-scroll" showNav={false} reviews={
              reviews.isPending || eligibility.isPending
                ? <section id="preview-reviews" aria-label="Loading ratings and reviews" className="mt-14 border-t border-gray-200 pt-8"><Skeleton className="h-8 w-52" /><Skeleton className="mt-5 h-6 w-44" /><Skeleton className="mt-6 h-28 w-full rounded-xl" /></section>
                : <ProductReviewsContent product={detail} average={detail.ratingAverage} reviews={reviews.data ?? null} eligibility={eligibility.data ?? null} eligibilityUnavailable={eligibility.isError} sectionId="preview-reviews" />
            } />
          </div>
        </div>
        {recommendations.data?.related.length ? <section aria-labelledby="preview-related-heading" className="mt-12 border-t border-slate-200 pt-8"><h2 id="preview-related-heading" className="text-xl font-bold">Related items</h2><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{recommendations.data.related.slice(0, 3).map(item => <ProductCard key={item.id} product={item} onOpen={() => chooseProduct(item)} actions={<AddToCartButton name={item.name} offerId={item.offerId} stockQuantity={item.stockQuantity} imageUrl={item.imageUrl} vendorName={item.vendor?.name} />} />)}</div></section> : null}
        {recommendations.data?.sameVendor.length ? <section aria-labelledby="preview-vendor-heading" className="mt-12 border-t border-slate-200 pt-8"><h2 id="preview-vendor-heading" className="text-xl font-bold">More from {detail.offers[0]?.vendor.name ?? 'this seller'}</h2><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{recommendations.data.sameVendor.slice(0, 3).map(item => <ProductCard key={item.id} product={item} onOpen={() => chooseProduct(item)} actions={<AddToCartButton name={item.name} offerId={item.offerId} stockQuantity={item.stockQuantity} imageUrl={item.imageUrl} vendorName={item.vendor?.name} />} />)}</div></section> : null}
      </>}
      </div>
    </div>
  </dialog>;
}
