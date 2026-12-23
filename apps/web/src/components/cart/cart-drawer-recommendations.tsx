'use client';

import { useState } from 'react';
import { useIsMutating } from '@tanstack/react-query';
import Image from 'next/image';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import type { ProductCardResponse } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { cartItemMutationFilter, useUpsertCartItem } from '@/lib/use-cart';
import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';
import { RecommendationExposure } from '@/components/product/recommendation-exposure';
import { recommendationTokenFor } from '@/lib/recommendation-attribution';
import { useCartRecommendations } from '@/lib/use-recommendations';

function Suggestion({ product, onNavigate }: { product: ProductCardResponse; onNavigate: () => void }) {
  const add = useUpsertCartItem();
  const pending = useIsMutating(cartItemMutationFilter(product.offerId)) > 0;
  const [error, setError] = useState('');
  async function addItem() {
    if (!product.offerId || pending) return;
    setError('');
    try { await add.mutateAsync({ vendorOfferId: product.offerId, quantity: 1, suppressFeedback: true, recommendationToken: recommendationTokenFor(`/products/${product.slug}`) }); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not add this product.'); }
  }
  return <article className="flex w-40 shrink-0 flex-col rounded-xl border border-slate-200 bg-white p-3"><Link href={`/products/${product.slug}`} onClick={onNavigate} className="min-w-0"><div className="relative h-28 w-full">{product.imageUrl && <Image src={product.imageUrl} alt="" fill sizes="136px" className="object-contain" unoptimized={!isFirstPartyImageUrl(product.imageUrl)} />}</div><h4 className="mt-2 line-clamp-2 min-h-10 text-sm font-semibold leading-5">{product.name}</h4></Link><span className="mt-2 text-sm font-bold text-[var(--shopnest-action)]">{formatPrice(product.priceCents)}</span>{product.hasVariants ? <Link href={`/products/${product.slug}`} onClick={onNavigate} className="mt-3 rounded-lg border border-sky-200 px-2 py-2 text-center text-xs font-bold text-[var(--shopnest-action)]">Choose options</Link> : <button type="button" disabled={pending || !product.offerId} onClick={() => void addItem()} className="mt-3 rounded-lg border border-sky-200 px-2 py-2 text-xs font-bold text-[var(--shopnest-action)] hover:bg-sky-50 disabled:opacity-50">Add to cart</button>}{error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}</article>;
}
export function CartDrawerRecommendations({ cartProductIds, onNavigate }: { cartProductIds: string[]; onNavigate: () => void }) {
  const products = useCartRecommendations(cartProductIds);
  if (!cartProductIds.length) return null;
  if (products.isPending) return <SkeletonStatus label="Loading more products" className="mt-8"><Skeleton className="mb-4 h-5 w-40" /><div className="flex gap-3 overflow-hidden"><Skeleton className="h-52 w-40 shrink-0 rounded-xl" /><Skeleton className="h-52 w-40 shrink-0 rounded-xl" /></div></SkeletonStatus>;
  const items = products.data?.items.filter((item) => !cartProductIds.includes(item.id) && !!item.offerId && item.stockQuantity > 0) ?? [];
  if (!items.length) return null;
  return <section aria-labelledby="drawer-explore-title" className="mt-8"><h3 id="drawer-explore-title" className="text-base font-bold text-slate-900">More to explore</h3><div tabIndex={0} aria-label="More products" className="scrollbar-hidden mt-4 flex snap-x gap-3 overflow-x-auto pb-2 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]">{items.map((product) => <div key={product.id} className="w-40 shrink-0"><RecommendationExposure product={product} token={products.data?.tracking?.token}><Suggestion product={product} onNavigate={onNavigate} /></RecommendationExposure></div>)}</div></section>;
}
