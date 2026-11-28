import type { HeroPromotions } from './get-hero-promotions';
import type { HeroSlide } from './hero-slides';

export function orderHeroSlides(slides: HeroSlide[], promotions: HeroPromotions): HeroSlide[] {
  const saving = (slide: HeroSlide) =>
    slide.image.trim() ? Math.max(0, promotions[slide.categorySlug]?.maxDiscountPercent ?? 0) : 0;

  return [...slides].sort((a, b) => saving(b) - saving(a));
}
