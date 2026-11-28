'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CartFeedbackContext, type CartFeedback } from './cart-feedback-context';
import { CartFeedbackDialog } from './cart-feedback-dialog';

/** One preview for every cart entry point; subsequent increases update the open dialog. */
export function CartFeedbackProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);
  const value = useMemo(() => ({ show: setFeedback }), []);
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
