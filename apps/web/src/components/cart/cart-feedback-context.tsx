'use client';

import { createContext, useContext } from 'react';

export interface CartFeedback {
  offerId: string;
  operation: 'add' | 'increase';
}

export const CartFeedbackContext = createContext<{
  show: (feedback: CartFeedback) => void;
}>({ show: () => {} });

export function useCartFeedback() {
  return useContext(CartFeedbackContext);
}
