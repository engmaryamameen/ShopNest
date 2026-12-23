'use client';

import { useQuery, useMutation, useQueryClient, type MutationFilters } from '@tanstack/react-query';
import { api, ApiError } from './api';
import type { Cart, CartItem } from './api-types';
import { useCartFeedback } from '@/components/cart/cart-feedback-context';

export type { Cart, CartItem } from './api-types';

export const CART_QUERY_KEY = ['cart'] as const;
export const CART_ITEMS_MUTATION_KEY = ['cart-items'] as const;

/** Quantity, removal and duplicate previews share state only for the same seller offer. */
export function cartItemMutationFilter(offerId?: string | null): MutationFilters {
  return {
    mutationKey: CART_ITEMS_MUTATION_KEY,
    predicate: (mutation) => {
      const variables = mutation.state.variables;
      return (
        !!offerId &&
        (typeof variables === 'string'
          ? variables === offerId
          : typeof variables === 'object' &&
            variables !== null &&
            'vendorOfferId' in variables &&
            variables.vendorOfferId === offerId)
      );
    },
  };
}

export function useCart(enabled = true) {
  return useQuery<Cart | null>({
    queryKey: CART_QUERY_KEY,
    queryFn: async () => {
      try {
        return await api.getCart();
      } catch (error) {
        // A failed request must not be mistaken for an empty cart.
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 30_000,
    refetchInterval: 20_000,
    enabled,
  });
}

export function useCartCount(enabled = true): number {
  const { data } = useCart(enabled);
  return data?.items?.length ?? 0;
}

export function useUpsertCartItem() {
  const queryClient = useQueryClient();
  const feedback = useCartFeedback();

  return useMutation({
    mutationKey: CART_ITEMS_MUTATION_KEY,
    mutationFn: ({ vendorOfferId, quantity, recommendationToken }: { vendorOfferId: string; quantity: number; feedbackRequestId?: number; suppressFeedback?: boolean; recommendationToken?: string }) =>
      api.upsertCartItem({ vendorOfferId, quantity, ...(recommendationToken ? { recommendationToken } : {}) }),

    onMutate: async ({ vendorOfferId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData<Cart | null>(CART_QUERY_KEY);

      queryClient.setQueryData<Cart | null>(CART_QUERY_KEY, (old) => {
        if (!old) return old;
        const exists = old.items.find((i) => i.vendorOfferId === vendorOfferId);
        if (exists) {
          return {
            ...old,
            items: old.items.map((i) =>
              i.vendorOfferId === vendorOfferId ? { ...i, quantity } : i,
            ),
          };
        }
        // A brand-new line can't be rendered correctly without its
        // vendor/product/price data (which this mutation doesn't return —
        // see api.ts's CartItemFromUpsert doc) — onSettled's refetch below
        // fills it in moments later; skip the optimistic insert rather
        // than render a placeholder with fabricated values.
        return old;
      });

      return { previousItem: previous?.items.find((item) => item.vendorOfferId === vendorOfferId) };
    },

    onSuccess: (_result, { vendorOfferId, quantity, feedbackRequestId, suppressFeedback }, context) => {
      const previousQuantity = context?.previousItem?.quantity ?? 0;
      if (!suppressFeedback && feedbackRequestId === undefined && quantity > previousQuantity) {
        feedback.show({ offerId: vendorOfferId, operation: previousQuantity ? 'increase' : 'add' });
      }
    },

    onError: (_err, { vendorOfferId }, context) => {
      if (!context?.previousItem) return;
      // Roll back only this line; another offer may have changed while this request ran.
      queryClient.setQueryData<Cart | null>(CART_QUERY_KEY, (cart) =>
        cart
          ? {
              ...cart,
              items: cart.items.map((item) =>
                item.vendorOfferId === vendorOfferId ? context.previousItem! : item,
              ),
            }
          : cart,
      );
    },

    // Refetch once the final overlapping edit settles so a response cannot erase a pending quantity.
    onSettled: () =>
      queryClient.isMutating({ mutationKey: CART_ITEMS_MUTATION_KEY }) === 1
        ? queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY })
        : undefined,
  });
}

export function useApplyPromotion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => api.applyPromotion(code),
    onSuccess: (cart) => queryClient.setQueryData(CART_QUERY_KEY, cart),
  });
}

export function useRemovePromotion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.removePromotion(),
    onSuccess: (cart) => queryClient.setQueryData(CART_QUERY_KEY, cart),
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: CART_ITEMS_MUTATION_KEY,
    mutationFn: (vendorOfferId: string) => api.removeCartItem(vendorOfferId),

    onMutate: async (vendorOfferId) => {
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previous = queryClient.getQueryData<Cart | null>(CART_QUERY_KEY);

      queryClient.setQueryData<Cart | null>(CART_QUERY_KEY, (old) =>
        old
          ? { ...old, items: old.items.filter((i: CartItem) => i.vendorOfferId !== vendorOfferId) }
          : old,
      );

      return { previousItem: previous?.items.find((item) => item.vendorOfferId === vendorOfferId) };
    },

    onError: (_err, vendorOfferId, context) => {
      if (!context?.previousItem) return;
      queryClient.setQueryData<Cart | null>(CART_QUERY_KEY, (cart) =>
        cart && !cart.items.some((item) => item.vendorOfferId === vendorOfferId)
          ? { ...cart, items: [...cart.items, context.previousItem!] }
          : cart,
      );
    },

    onSettled: () =>
      queryClient.isMutating({ mutationKey: CART_ITEMS_MUTATION_KEY }) === 1
        ? queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY })
        : undefined,
  });
}
