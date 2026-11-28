'use client';

import { useQueries } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { HeroPromotions } from './get-hero-promotions';
import { heroQueryKeys } from './hero-query-keys';
import { HERO_SLIDES } from './hero-slides';

const categories = [...new Set(HERO_SLIDES.map((slide) => slide.categorySlug))];

export function useHeroPromotions(initialPromotions: HeroPromotions) {
  const queries = useQueries({
    queries: categories.map((category) => ({
      queryKey: heroQueryKeys.promotion(category),
      queryFn: () => api.categoryPromotion(category),
      initialData: initialPromotions[category],
      staleTime: 30_000,
      refetchInterval: 60_000,
      refetchOnWindowFocus: 'always' as const,
    })),
  });

  return Object.fromEntries(
    categories.map((category, index) => {
      const query = queries[index];
      // A failed refresh must not leave an unverified sale claim on screen.
      return [category, query.isError ? null : query.data?.maxDiscountPercent ?? null];
    }),
  ) as Record<string, number | null>;
}
