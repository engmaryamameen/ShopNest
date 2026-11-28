'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ProductCardData } from './product.types';

/** Fetch full specifications and seller offers only when a shopper opens a preview. */
export function useProductPreview(product: ProductCardData) {
  const query = useQuery({
    queryKey: ['product-preview', product.slug],
    queryFn: () => api.getProduct(product.slug),
    staleTime: 30_000,
  });
  const [variantId, setVariantId] = useState('');
  const [offerId, setOfferId] = useState(product.offerId ?? '');
  const variants = query.data?.variants ?? [];
  const offers = (query.data?.offers ?? [])
    .filter((offer) => !variants.length || offer.variantId === variantId)
    .sort(
      (a, b) =>
        Number(b.stockQuantity > 0) - Number(a.stockQuantity > 0) || a.priceCents - b.priceCents,
    );
  const offer = offers.find((item) => item.id === offerId) ?? offers[0];
  function selectVariant(id: string) {
    setVariantId(id);
    setOfferId('');
  }
  return { ...query, variants, offers, offer, variantId, selectVariant, setOfferId };
}
