'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export function useSavedDeliveryAddresses(userId: string | undefined, open: boolean) {
  return useQuery({
    queryKey: ['delivery-addresses', userId ?? 'guest'],
    queryFn: () => api.listAddresses(),
    enabled: open && Boolean(userId),
    staleTime: 0,
    retry: false,
  });
}
