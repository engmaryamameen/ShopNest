'use client';

import { usePersonalRecommendations } from '@/lib/use-recommendations';
import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';
import { RecommendationExposure } from '@/components/product/recommendation-exposure';
import { StorefrontProductCard } from '@/components/product/storefront-product-card';
import { HomeProductRail } from './home-product-rail';

const reasons: Record<string, string> = { based_on_purchases: 'Related to your purchases', based_on_cart: 'Related to your cart', based_on_searches: 'Inspired by your searches', based_on_views: 'From your recent browsing', based_on_clicks: 'Related to products you explored' };
export function PersonalRecommendations() {
  const result = usePersonalRecommendations();
  return <div className="mx-auto w-full min-w-0 max-w-[1376px]">
    {result.isPending ? <SkeletonStatus label="Finding products for you"><Skeleton className="h-7 w-60" /><div className="mt-5 flex gap-4 overflow-hidden">{[0, 1, 2, 3].map(index => <Skeleton key={index} className="h-80 w-64 shrink-0 rounded-xl" />)}</div></SkeletonStatus> : result.data?.items.length ? <HomeProductRail title={result.data.meta.personalized ? 'Recommended for you' : 'Discover products'} products={result.data.items} href="/shop" linkLabel="Browse all products" desktopNavigation renderProduct={product => {
      const item = result.data!.items.find(item => item.id === product.id)!;
      return <RecommendationExposure product={item} token={result.data?.tracking?.token}><StorefrontProductCard product={item} beforeActions={item.recommendation && <p className="text-xs leading-5 text-slate-500">{reasons[item.recommendation.reason] ?? 'Based on your shopping activity'}</p>} /></RecommendationExposure>;
    }} /> : <p role="status" className="text-sm text-slate-500">{result.isError ? 'Recommendations are temporarily unavailable. You can keep browsing the shop.' : 'More recommendations will appear as you explore the shop.'}</p>}
  </div>;
}
