'use client';

import Link from 'next/link';
import { useId, useRef, useState, type ReactNode } from 'react';
import { ChevronRightIcon } from '@/assets/icons';
import { ProductArrowIcon } from '@/components/ui/icons/product-icons';
import { HorizontalFadeScroll } from '@/components/shared/horizontal-fade-effect';
import { StorefrontProductCard } from '@/components/product/storefront-product-card';
import type { ProductCardData } from '@/components/product/product.types';

export function HomeProductRail({
  title, products, href, linkLabel, emptyMessage, desktopNavigation = false, renderProduct,
}: {
  title: ReactNode;
  products: ProductCardData[];
  href: string;
  linkLabel: string;
  emptyMessage?: string;
  desktopNavigation?: boolean;
  renderProduct?: (product: ProductCardData, index: number) => ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [scrollState, setScrollState] = useState({ canScrollLeft: false, canScrollRight: false });
  const showDesktopNavigation = desktopNavigation && products.length > 0;

  function scroll(direction: 'previous' | 'next') {
    const viewport = scrollRef.current;
    if (!viewport) return;
    viewport.scrollBy({
      left: viewport.clientWidth * 1.2 * (direction === 'next' ? 1 : -1),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }
  if (!products.length && !emptyMessage) return null;

  return (
    <section aria-labelledby={titleId} className="group/rail mx-auto w-full min-w-0 max-w-[1376px]">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100">
        <h2 id={titleId} className="-mb-px border-b-2 border-[var(--shopnest-action)] pb-3 text-lg font-semibold leading-7 text-slate-600 sm:text-xl">
          {title}
        </h2>
        <div className="flex shrink-0 items-center gap-3 lg:pb-2">
          <Link href={href} aria-label={linkLabel} className={`-mr-1 inline-flex min-h-11 items-center gap-1 rounded-sm px-1 text-xs font-medium text-slate-700 transition-opacity hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none sm:text-sm ${showDesktopNavigation ? 'lg:pointer-events-none lg:opacity-0 lg:group-hover/rail:pointer-events-auto lg:group-hover/rail:opacity-100 lg:group-focus-within/rail:pointer-events-auto lg:group-focus-within/rail:opacity-100' : ''}`}>
            View all <ChevronRightIcon className="size-4 text-[var(--shopnest-action)]" />
          </Link>
          {showDesktopNavigation && (
            <div className="hidden items-center gap-2 lg:flex">
              {(['previous', 'next'] as const).map((direction) => (
                <button
                  key={direction}
                  type="button"
                  aria-label={`${direction === 'previous' ? 'Previous' : 'Next'} products`}
                  disabled={direction === 'previous' ? !scrollState.canScrollLeft : !scrollState.canScrollRight}
                  onClick={() => scroll(direction)}
                  className="grid size-9 place-items-center rounded-full bg-[#f5f5f5] text-slate-800 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-[#f5f5f5] motion-reduce:transition-none"
                >
                  <ProductArrowIcon className={`size-4 ${direction === 'previous' ? 'rotate-180' : ''}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </header>
      {products.length ? (
        <HorizontalFadeScroll
          scrollRef={scrollRef}
          onScrollStateChange={showDesktopNavigation ? setScrollState : undefined}
          fadeSize="compact"
          className="mt-5"
          viewportClassName="grid auto-cols-[min(46vw,210px)] grid-flow-col gap-3 overflow-x-auto scroll-smooth scroll-px-0.5 snap-x snap-proximity px-0.5 pb-4 pt-0.5 motion-reduce:scroll-auto sm:auto-cols-[min(30vw,230px)] sm:gap-4 lg:auto-cols-[280px]"
        >
          {products.map((product, index) => (
            renderProduct ? <div key={product.id} className="min-w-0 h-full">{renderProduct(product, index)}</div> : <StorefrontProductCard key={product.id} product={product} priority={index < 4} />
          ))}
        </HorizontalFadeScroll>
      ) : (
        <p role="status" className="mt-5 text-sm text-slate-500">{emptyMessage}</p>
      )}
    </section>
  );
}
