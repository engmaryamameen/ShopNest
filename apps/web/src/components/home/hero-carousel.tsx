'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { HERO_SLIDES, type HeroSlide } from './hero-slides';
import { HeroControls } from './hero-controls';
import { useHeroCarousel } from './use-hero-carousel';
import { useHeroPromotions } from './use-hero-promotions';
import type { HeroPromotions } from './get-hero-promotions';
import { orderHeroSlides } from './order-hero-slides';

const imageLayoutClasses: Record<HeroSlide['imageLayout'], string> = {
  full: 'lg:object-bottom',
  right: 'lg:object-top',
  contain: 'lg:object-contain lg:object-right',
};

const mobileImageFocusClasses: Record<NonNullable<HeroSlide['mobileImageFocus']>, string> = {
  center: 'object-center',
  right: 'object-right',
};

export function HeroCarousel({ promotions }: { promotions: HeroPromotions }) {
  // Set the campaign order once per visit so live price refreshes never jump slides.
  const [slides] = useState(() => orderHeroSlides(HERO_SLIDES, promotions));
  const carousel = useHeroCarousel(slides.length);
  const discounts = useHeroPromotions(promotions);
  return (
    <section
      aria-roledescription={slides.length > 1 ? 'carousel' : undefined}
      aria-label="Featured ShopNest campaigns"
      className="group/hero relative isolate bg-white"
      onMouseEnter={() => carousel.setHoverPaused(true)}
      onMouseLeave={() => carousel.setHoverPaused(false)}
      onFocusCapture={(event) => carousel.setFocusPaused(event.target.matches(':focus-visible'))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) carousel.setFocusPaused(false);
      }}
      onTouchStart={carousel.onTouchStart}
      onTouchEnd={carousel.onTouchEnd}
      onTouchCancel={carousel.onTouchCancel}
      onKeyDown={(event) => {
        if (slides.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
          event.preventDefault();
          carousel.selectSlide(carousel.activeIndex + (event.key === 'ArrowRight' ? 1 : -1));
        }
      }}
    >
      <h1 className="sr-only">ShopNest — discover your next everyday favorite</h1>
      <div className="relative h-[360px] overflow-hidden bg-[#023337] sm:h-[400px] lg:h-[clamp(360px,28vw,480px)]">
        {slides.map((slide, index) => {
          const active = index === carousel.activeIndex;
          const discount = discounts[slide.categorySlug];
          return (
            <article
              key={slide.id}
              aria-roledescription={slides.length > 1 ? 'slide' : undefined}
              aria-label={
                slides.length > 1
                  ? `${index + 1} of ${slides.length}: ${slide.title}`
                  : slide.title.replace('\n', ' ')
              }
              aria-hidden={!active}
              inert={!active}
              className={`absolute inset-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${active ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
            >
              <div className={`absolute inset-0 ${slide.imageLayout === 'right' ? 'lg:left-[30%]' : ''}`}>
                <Image
                  src={slide.image}
                  alt={slide.imageAlt}
                  fill
                  priority={index === 0}
                  quality={90}
                  sizes={slide.imageLayout === 'right' ? '(min-width: 1024px) 70vw, 100vw' : '100vw'}
                  className={`object-cover ${slide.mobileImageFocus ? mobileImageFocusClasses[slide.mobileImageFocus] : 'object-[72%_center]'} ${imageLayoutClasses[slide.imageLayout]}`}
                  onLoad={() => carousel.markLoaded(index)}
                />
              </div>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(90deg,#023337_0%,rgba(2,51,55,0.92)_35%,rgba(2,51,55,0.18)_100%)] sm:bg-[linear-gradient(90deg,#023337_0%,rgba(2,51,55,0.85)_35%,transparent_85%)] lg:bg-[linear-gradient(90deg,#023337_0%,#023337_30%,rgba(2,51,55,0.75)_44%,transparent_72%)]"
              />
              <div className="relative mx-auto flex h-full max-w-[1440px] items-center px-6 pb-5 sm:px-10 lg:px-16 lg:pb-10">
                <div className="max-w-[260px] font-inter text-white sm:max-w-[400px] lg:max-w-[45%]">
                  <p className="mb-3 text-lg font-normal leading-[1.3] sm:text-[22px] lg:text-[26px]">
                    {discount ? 'Discover the Latest Deals –' : slide.introduction}
                  </p>
                  <h2 className={`whitespace-pre-line text-[30px] font-bold leading-[1.08] tracking-[-0.035em] sm:text-[36px] lg:text-[40px] ${discount ? 'italic' : ''}`}>
                    {discount ? `Up to ${discount}% off!` : slide.title}
                  </h2>
                  <p className="mt-4 max-w-[300px] text-[13px] font-medium leading-[22px] text-white [font-family:var(--font-playwrite-guides)] sm:text-sm">
                    {discount ? 'On selected items. Explore current offers.' : slide.description}
                  </p>
                  <Link
                    href={slide.href}
                    tabIndex={active ? 0 : -1}
                    className="mt-6 inline-flex min-h-[42px] min-w-[180px] items-center justify-center rounded-full bg-[#EAF8E7] px-3 py-2 text-base font-bold leading-[19px] text-[#023337] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none"
                  >
                    {slide.ctaLabel}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <HeroControls
        slides={slides}
        activeIndex={carousel.activeIndex}
        paused={carousel.userPaused}
        reducedMotion={carousel.reducedMotion}
        onSelect={carousel.selectSlide}
        onToggle={carousel.toggleAutoplay}
      />
      {slides.length > 1 && (
        <p
          className="sr-only"
          aria-live={carousel.userPaused ? 'polite' : 'off'}
          aria-atomic="true"
        >
          {carousel.activeIndex + 1} of {slides.length}:{' '}
          {slides[carousel.activeIndex].title}
        </p>
      )}
    </section>
  );
}
