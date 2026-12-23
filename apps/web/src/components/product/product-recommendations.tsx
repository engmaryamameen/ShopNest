'use client';

import { useProductRecommendations } from '@/lib/use-recommendations';
import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';
import { StorefrontProductCard } from './storefront-product-card';
import { RecommendationExposure } from './recommendation-exposure';
import type { ProductCardResponse } from '@/lib/api-types';

const reasons: Record<string, string> = { similar_details: 'Similar features and details', same_category: 'In the same category', related_category: 'In a related category' };

function ProductRow({ title, id, products, token }: { title: string; id: string; products: ProductCardResponse[]; token?: string | null }) {
  if (!products.length) return null;
  return <section aria-labelledby={id} className="mt-12 border-t border-slate-200 pt-8">
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
      <h2 id={id} className="font-[family-name:var(--font-jakarta)] text-2xl font-bold tracking-tight text-slate-950">{title}</h2>
      {id === 'similar-products-heading' && <details className="max-w-md text-xs leading-5 text-slate-500"><summary className="cursor-pointer rounded-sm hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]">How these are chosen</summary><p className="mt-2">Primarily based on this product’s category, description and features. When personalization is on, recent shopping activity helps order these matches. Prices and seller availability are checked now. Manage personalization in your account’s personal details.</p></details>}
    </div>
    <div className="mt-5 grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map(item => <RecommendationExposure key={item.id} product={item} token={token}><StorefrontProductCard product={item} beforeActions={item.recommendation && <p className="text-xs leading-5 text-slate-500">{reasons[item.recommendation.reason] ?? 'Related to this product'}</p>} /></RecommendationExposure>)}
    </div>
  </section>;
}
export function ProductRecommendations({ slug }: { slug: string }) {
  const result = useProductRecommendations(slug);
  if (result.isPending) return <SkeletonStatus label="Finding similar products" className="mt-12 border-t border-slate-200 pt-8"><Skeleton className="h-7 w-48" /><div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map(index => <Skeleton key={index} className="h-72 rounded-xl" />)}</div></SkeletonStatus>;
  if (!result.data) return null;
  return <>
    <ProductRow title="Similar products" id="similar-products-heading" products={result.data.related} token={result.data.tracking?.token} />
    <ProductRow title={result.data.sameVendor[0]?.vendor?.name ? `More from ${result.data.sameVendor[0].vendor.name}` : 'More from this seller'} id="same-vendor-products-heading" products={result.data.sameVendor.slice(0, 4)} />
  </>;
}
