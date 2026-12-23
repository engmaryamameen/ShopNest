'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { useShoppingContext } from './shopping-activity';
import { useDeliveryLocation } from '@/components/shop/nav/use-delivery-location';

/** Activity is sampled when a placement loads. Clicking a recommendation must
 * not replace its row and unmount an open product preview mid-interaction. */
export function useProductRecommendations(slug: string, enabled = true) {
  const activity = useShoppingContext();
  const postalCode = useDeliveryLocation(activity.scope === 'guest' ? undefined : activity.scope).location?.postalCode;
  return useQuery({ queryKey: ['recommendations', 'product', activity.scope, slug, activity.context.enabled, postalCode], queryFn: () => api.getProductRecommendations(slug, { limit: 4, ...(postalCode ? { postalCode } : {}) }, activity.context), enabled: enabled && activity.ready, staleTime: 30_000, retry: false });
}
export function useCartRecommendations(productIds: string[]) {
  const activity = useShoppingContext();
  const postalCode = useDeliveryLocation(activity.scope === 'guest' ? undefined : activity.scope).location?.postalCode;
  const context = [...new Set(productIds)].slice(0, 10).sort();
  return useQuery({ queryKey: ['recommendations', 'cart', activity.scope, context, activity.context.enabled, postalCode], queryFn: () => api.getCartRecommendations(context, activity.context, postalCode), enabled: context.length > 0 && activity.ready, staleTime: 30_000, retry: false });
}
export function usePersonalRecommendations() {
  const activity = useShoppingContext();
  const postalCode = useDeliveryLocation(activity.scope === 'guest' ? undefined : activity.scope).location?.postalCode;
  return useQuery({ queryKey: ['recommendations', 'personal', activity.scope, activity.context.enabled, postalCode], queryFn: () => api.getPersonalRecommendations(activity.context, postalCode), enabled: activity.ready, staleTime: 30_000, refetchOnMount: 'always', retry: false });
}
