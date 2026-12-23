'use client';
import { useEffect } from 'react';
import { recordShoppingActivity } from '@/lib/shopping-activity';
import { useUserStore } from '@/store/user.store';

import type { ProductDetailResponse } from '@/lib/api-types';
import { StarRating } from './star-rating';
import { ProductWishlistHeart } from './product-wishlist-heart';
import { ProductPurchaseOptions } from './product-purchase-options';

export function ProductHeroDetails({ product, titleLevel = 1 }: { product: ProductDetailResponse; titleLevel?: 1 | 2 }) {
  const userId = useUserStore(state => state.user?.id);
  useEffect(() => { recordShoppingActivity('views', product.id); }, [product.id, userId]);
  const titleClass = 'mt-3 font-[family-name:var(--font-jakarta)] text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-slate-950 sm:text-[32px]';
  return <>
    <div className="flex items-center justify-between gap-4">
      <p className="min-w-0 text-sm font-semibold text-[#0077b6]">{[product.brand?.name, product.category?.name].filter(Boolean).join(' · ')}</p>
      <ProductWishlistHeart productId={product.id} slug={product.slug} />
    </div>
    {titleLevel === 1 ? <h1 className={titleClass}>{product.name}</h1> : <h2 className={titleClass}>{product.name}</h2>}
    <div className="mt-2"><StarRating average={product.ratingAverage} count={product.ratingCount} soldCount={product.signals?.soldCount} targetId={titleLevel === 2 ? 'preview-reviews' : 'reviews'} /></div>
    <ProductPurchaseOptions product={product} id={titleLevel === 2 ? 'preview-purchase-options' : 'purchase-options'} />
  </>;
}
