'use client';

import Link from 'next/link';
import { formatPrice } from '@/lib/format-price';
import type { HeroDiscountedProduct } from './hero-features.types';
import { HeroProductImage } from './hero-product-image';
import { heroProductName } from './hero-product-name';
import { useHeroCarousel } from './use-hero-carousel';

export function HeroDiscountedOffers({ products }: { products: HeroDiscountedProduct[] }) {
  const carousel = useHeroCarousel(products.length);
  const multiple = products.length > 1;

  if (!products.length) return null;

  return (
    <section
      aria-label="Discounted products"
      aria-roledescription={multiple ? 'carousel' : undefined}
      className="relative col-span-2 grid min-w-0 rounded-xl bg-white shadow-[0_1px_3px_rgb(0_0_0/20%)] transition-shadow duration-200 hover:shadow-[0_3px_8px_rgb(0_0_0/16%)] motion-reduce:transition-none"
      onMouseEnter={() => carousel.setHoverPaused(true)}
      onMouseLeave={() => carousel.setHoverPaused(false)}
      onFocusCapture={() => carousel.setFocusPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) carousel.setFocusPaused(false);
      }}
      onTouchStart={carousel.onTouchStart}
      onTouchEnd={carousel.onTouchEnd}
      onTouchCancel={carousel.onTouchCancel}
    >
      {products.map((product, index) => {
        const name = heroProductName(product);
        const active = index === carousel.activeIndex;
        return (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            aria-label={`Shop ${name}, save ${formatPrice(product.compareAtPriceCents - product.priceCents)}`}
            aria-roledescription={multiple ? 'slide' : undefined}
            aria-hidden={!active}
            inert={!active}
            tabIndex={active ? 0 : -1}
            className={`group/feature flex min-h-[165px] min-w-0 items-center gap-2 rounded-xl bg-white p-3 transition-opacity duration-300 ease-in-out [grid-area:1/1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none ${active ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
          >
            <span className="relative block h-32 w-[45%] shrink-0 bg-white">
              <HeroProductImage
                src={product.imageUrl}
                alt=""
                sizes="(max-width: 639px) 40vw, (max-width: 1023px) 20vw, 180px"
                onReady={() => carousel.markLoaded(index)}
              />
            </span>
            <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
              <span className="rounded-br-xl rounded-tl-xl bg-[#2924AE] px-3 py-0.5 text-[10px] font-semibold leading-4 text-white">
                {formatPrice(product.compareAtPriceCents - product.priceCents)} off
              </span>
              <span className="line-clamp-2 text-sm font-medium leading-5 text-slate-900" title={name}>
                {name}
              </span>
              <span className="text-base font-bold leading-6 text-slate-900">
                {formatPrice(product.priceCents)}
              </span>
              <span className="mt-1 inline-flex min-h-7 w-full max-w-[120px] items-center justify-center rounded-full bg-[#EAF8E7] px-3 text-xs font-bold text-[#023337] shadow-sm">
                Shop Now
              </span>
            </span>
          </Link>
        );
      })}
      {multiple && !carousel.reducedMotion && (
        <button
          type="button"
          onClick={carousel.toggleAutoplay}
          className="sr-only focus:not-sr-only focus:absolute focus:right-2 focus:top-2 focus:z-20 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-xs focus:text-slate-700 focus:shadow-sm focus:outline-2 focus:outline-[var(--shopnest-action)]"
        >
          {carousel.userPaused ? 'Play discounted offers' : 'Pause discounted offers'}
        </button>
      )}
    </section>
  );
}
