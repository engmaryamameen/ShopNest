'use client';

import { createContext, useContext } from 'react';

export interface CartFeedback {
  offerId: string;
  operation: 'add' | 'increase';
  requestId?: number;
  pending?: boolean;
  preview?: { name: string; imageUrl?: string | null; vendorName?: string | null };
}

export const CartFeedbackContext = createContext<{
  show: (feedback: CartFeedback) => void;
  begin: (feedback: CartFeedback) => number;
  confirm: (requestId: number) => void;
  dismiss: (requestId: number) => void;
}>({ show: () => {}, begin: () => 0, confirm: () => {}, dismiss: () => {} });

export function useCartFeedback() {
  return useContext(CartFeedbackContext);
}
