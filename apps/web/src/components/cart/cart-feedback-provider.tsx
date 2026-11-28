'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CartFeedbackContext, type CartFeedback } from './cart-feedback-context';
import { CartFeedbackDialog } from './cart-feedback-dialog';

/** One preview for every cart entry point; subsequent increases update the open dialog. */
export function CartFeedbackProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);
  const nextRequestId = useRef(0);
  const value = useMemo(() => ({
    show: setFeedback,
    begin: (details: CartFeedback) => {
      const requestId = ++nextRequestId.current;
      setFeedback({ ...details, requestId, pending: true });
      return requestId;
    },
    confirm: (requestId: number) => setFeedback((current) => current?.requestId === requestId ? { ...current, pending: false } : current),
    dismiss: (requestId: number) => setFeedback((current) => current?.requestId === requestId ? null : current),
  }), []);
  return (
    <CartFeedbackContext.Provider value={value}>
      {children}
      {feedback &&
        createPortal(
          <CartFeedbackDialog feedback={feedback} onClose={() => setFeedback(null)} />,
          document.body,
        )}
    </CartFeedbackContext.Provider>
  );
}
