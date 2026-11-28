'use client';

import Link from 'next/link';
import { ArrowRightIcon } from '@/assets/icons';
import type { HeroCollectionProduct } from './hero-features.types';
import { HeroProductImage } from './hero-product-image';
import { useHeroCarousel } from './use-hero-carousel';

type RotationProps = {
  title: string;
  products: HeroCollectionProduct[];
} & (
  | { variant: 'feature'; href: string; actionLabel: string }
  | { variant: 'tile' }
);

export function HeroProductRotation(props: RotationProps) {
  const { title, products } = props;
  const carousel = useHeroCarousel(products.length);
  const featured = props.variant === 'feature';
  const multiple = products.length > 1;
  const activeIndex = products.length ? carousel.activeIndex % products.length : 0;

  if (!products.length) return null;

  return (
    <article
      aria-label={title}
      aria-roledescription={multiple ? 'carousel' : undefined}
      className={featured
        ? 'relative flex min-w-0 flex-col rounded-xl bg-white p-5 shadow-[0_2px_12px_rgb(15_23_42/8%)] sm:p-6'
        : 'relative h-28 min-w-0 rounded-xl bg-white shadow-[0_1px_3px_rgb(0_0_0/20%)] transition-shadow duration-200 hover:shadow-[0_2px_6px_rgb(0_0_0/16%)] motion-reduce:transition-none sm:h-[117px]'}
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
      {featured && (
        <h2 className="text-xl font-semibold leading-7 tracking-tight text-slate-900">{title}</h2>
      )}
      <div className={featured
        ? 'relative my-3 h-44 bg-white sm:h-48 lg:h-auto lg:min-h-48 lg:flex-1'
        : 'absolute inset-0'}>
        {products.map((product, index) => {
          const active = index === activeIndex;
          return (
            <Link
              key={product.id}
              href={product.href}
              aria-label={`${title}: ${product.title}`}
              title={product.title}
              aria-hidden={!active}
              inert={!active}
              tabIndex={active ? 0 : -1}
              className={`group/feature absolute inset-0 rounded-xl transition-opacity duration-300 ease-in-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none ${active ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
            >
              <span className={featured ? 'absolute inset-0' : 'absolute inset-x-0 bottom-6 top-0'}>
                <HeroProductImage
                  src={product.imageUrl}
                  alt=""
                  sizes={featured
                    ? '(max-width: 639px) 85vw, (max-width: 1023px) 40vw, 440px'
                    : '(max-width: 639px) 40vw, (max-width: 1023px) 20vw, 206px'}
                  onReady={() => carousel.markLoaded(index)}
                />
              </span>
            </Link>
          );
        })}
      </div>
      {props.variant === 'feature' ? (
        <Link
          href={props.href}
          className="relative inline-flex items-center justify-between gap-2 rounded-sm text-sm font-semibold text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]"
        >
          {props.actionLabel} <ArrowRightIcon className="size-4" />
        </Link>
      ) : (
        <span className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 truncate text-xs leading-[14px] text-slate-900">
          {title}
        </span>
      )}
      {multiple && !carousel.reducedMotion && (
        <button
          type="button"
          onClick={carousel.toggleAutoplay}
          className="sr-only focus:not-sr-only focus:absolute focus:right-2 focus:top-2 focus:z-20 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-xs focus:text-slate-700 focus:shadow-sm focus:outline-2 focus:outline-[var(--shopnest-action)]"
        >
          {carousel.userPaused ? `Play ${title} preview` : `Pause ${title} preview`}
        </button>
      )}
    </article>
  );
}
