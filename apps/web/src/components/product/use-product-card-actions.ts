'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { CART_QUERY_KEY } from '@/lib/use-cart';
import { useUserStore } from '@/store/user.store';
import type { ProductCardData } from './product.types';

/** Share saved state across homepage, listing and wishlist cards without per-card requests. */
export function useProductCardActions(product: ProductCardData, initiallySaved = false) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useUserStore((state) => state.user?.id);
  const wishlistKey = ['product-card-wishlist', userId ?? 'guest'];
  const wishlist = useQuery<ProductCardData[]>({
    queryKey: wishlistKey,
    queryFn: () => api.listWishlist(),
    enabled: !!userId,
    staleTime: 60_000,
    retry: false,
  });
  const saved = wishlist.data?.some((item) => item.id === product.id) ?? initiallySaved;
  const [cartPending, startCart] = useTransition();
  const [wishlistPending, startWishlist] = useTransition();
  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    tone: 'success' | 'error';
  } | null>(null);
  const productUrl = `/products/${product.slug}`;

  function failed(error: unknown, fallback: string) {
    if (error instanceof ApiError && error.status === 401) {
      router.push(`/login?returnTo=${encodeURIComponent(productUrl)}`);
    } else {
      setNotice({
        title: 'Please try again',
        message: error instanceof ApiError ? error.message : fallback,
        tone: 'error',
      });
    }
  }

  function addToCart() {
    if (!product.offerId || product.stockQuantity <= 0 || cartPending) return;
    setNotice(null);
    startCart(async () => {
      try {
        await api.upsertCartItem({ vendorOfferId: product.offerId!, quantity: 1 });
        await queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
        setNotice({
          title: 'Added to cart',
          message: 'Your cart has been updated.',
          tone: 'success',
        });
        router.refresh();
      } catch (error) {
        failed(error, 'Unable to add this product.');
      }
    });
  }

  function toggleWishlist() {
    if (wishlistPending) return;
    setNotice(null);
    startWishlist(async () => {
      try {
        await queryClient.cancelQueries({ queryKey: wishlistKey });
        if (saved) await api.removeFromWishlist(product.id);
        else await api.addToWishlist(product.id);
        queryClient.setQueryData<ProductCardData[]>(wishlistKey, (items = []) =>
          saved
            ? items.filter((item) => item.id !== product.id)
            : [...items.filter((item) => item.id !== product.id), product],
        );
        void queryClient.invalidateQueries({ queryKey: wishlistKey });
        setNotice({
          title: saved ? 'Removed from wishlist' : 'Saved to wishlist',
          message: saved
            ? 'Your wishlist has been updated.'
            : 'Find this product in your wishlist.',
          tone: 'success',
        });
        router.refresh();
      } catch (error) {
        failed(error, 'Unable to update your wishlist.');
      }
    });
  }
  return { saved, cartPending, wishlistPending, addToCart, toggleWishlist, notice };
}
