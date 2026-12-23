'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useIsMutating, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/toast';
import { useUserStore } from '@/store/user.store';
import { useCartFeedback, type CartFeedback } from '@/components/cart/cart-feedback-context';
import { ApiError } from './api';
import { cartItemMutationFilter, useCart, useUpsertCartItem, useRemoveCartItem } from './use-cart';
import { recommendationTokenFor } from './recommendation-attribution';

/** Offer-scoped stock, quantity and errors shared by cards, previews and product pages. */
export function useCartOfferActions({
  offerId,
  stockQuantity,
  returnTo,
  preview,
}: {
  offerId?: string | null;
  stockQuantity: number;
  returnTo: string;
  preview?: CartFeedback['preview'];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();
  const feedback = useCartFeedback();
  const userId = useUserStore((state) => state.user?.id);
  const cart = useCart();
  const upsert = useUpsertCartItem();
  const remove = useRemoveCartItem();
  const mutationFilter = cartItemMutationFilter(offerId);
  const cartMutations = useIsMutating(mutationFilter);
  const [cartActionPending, setCartActionPending] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const cartBusy = useRef(false);
  const cartPending = cartActionPending || cartMutations > 0;
  const cartItem =
    mounted && cart.data && (userId ? cart.data.userId === userId : !cart.data.userId)
      ? cart.data?.items.find((item) => item.vendorOfferId === offerId)
      : undefined;
  const cartQuantity = cartItem?.quantity ?? 0;
  const cartOwnerMismatch = !!cart.data && (userId ? cart.data.userId !== userId : !!cart.data.userId);
  const cartLoading = !mounted || cart.isPending || cartOwnerMismatch;
  const maxQuantity = Math.max(
    0,
    Math.min(cart.data?.maxQuantityPerProduct ?? 10, cartItem?.stockQuantity ?? stockQuantity),
  );

  function failed(error: unknown, fallback: string, outsideDialog = false) {
    if (error instanceof ApiError && error.status === 401) {
      router.push(`/login?returnTo=${encodeURIComponent(returnTo)}`, { scroll: false });
    } else {
      toast({
        title: 'Please try again',
        message: error instanceof ApiError ? error.message : fallback,
        outsideDialog,
      });
    }
  }

  async function setCartQuantity(quantity: number) {
    if (
      !offerId ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > maxQuantity ||
      cartPending ||
      cartBusy.current ||
      queryClient.isMutating(mutationFilter) > 0 ||
      cartLoading ||
      quantity === cartQuantity
    )
      return;
    cartBusy.current = true;
    setCartActionPending(true);
    const feedbackRequestId = !cartQuantity && preview
      ? feedback.begin({ offerId, operation: 'add', preview })
      : undefined;
    try {
      await upsert.mutateAsync({ vendorOfferId: offerId, quantity, feedbackRequestId, recommendationToken: quantity > cartQuantity ? recommendationTokenFor(returnTo) : undefined });
      if (feedbackRequestId !== undefined) feedback.confirm(feedbackRequestId);
    } catch (error) {
      if (feedbackRequestId !== undefined) feedback.dismiss(feedbackRequestId);
      failed(error, 'Unable to update your cart.', feedbackRequestId !== undefined);
    } finally {
      cartBusy.current = false;
      setCartActionPending(false);
    }
  }

  function addToCart() {
    if (!cartQuantity) void setCartQuantity(1);
  }

  async function removeFromCart() {
    if (
      !offerId ||
      !cartQuantity ||
      cartPending ||
      cartBusy.current ||
      queryClient.isMutating(mutationFilter) > 0
    )
      return;
    cartBusy.current = true;
    setCartActionPending(true);
    try {
      await remove.mutateAsync(offerId);
      toast({
        title: 'Removed from cart',
        message: 'Your cart has been updated.',
        tone: 'success',
      });
    } catch (error) {
      failed(error, 'Unable to remove this product.');
    } finally {
      cartBusy.current = false;
      setCartActionPending(false);
    }
  }

  return {
    cartPending,
    cartLoading,
    cartQuantity,
    maxQuantity,
    setCartQuantity,
    removeFromCart,
    addToCart,
  };
}
