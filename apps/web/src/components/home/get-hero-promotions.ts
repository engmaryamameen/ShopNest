import { api } from '@/lib/api';
import type { CategoryPromotionResponse } from '@/lib/api-types';
import { HERO_SLIDES } from './hero-slides';

export type HeroPromotions = Record<string, CategoryPromotionResponse>;

export async function getHeroPromotions(): Promise<HeroPromotions> {
  const categories = [...new Set(HERO_SLIDES.map((slide) => slide.categorySlug))];
  const results = await Promise.allSettled(categories.map(api.categoryPromotion));
  return Object.fromEntries(
    results.flatMap((result, index) =>
      result.status === 'fulfilled' ? [[categories[index], result.value]] : [],
    ),
  );
}
