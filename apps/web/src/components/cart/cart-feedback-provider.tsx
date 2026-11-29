'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CartFeedbackContext, type CartFeedback } from './cart-feedback-context';
import { CartDrawer } from './cart-drawer';
import { CartFeedbackDialog } from './cart-feedback-dialog';

/** One preview for every cart entry point; subsequent increases update the open dialog. */
export function CartFeedbackProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);
  const nextRequestId = useRef(0);
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({
    openCart: () => { setFeedback(null); setOpen(true); },
    closeCart: () => { setOpen(false); setFeedback(null); },
    show: (details: CartFeedback) => { setOpen(false); setFeedback(details); },
    begin: (details: CartFeedback) => {
      const requestId = ++nextRequestId.current;
      setFeedback({ ...details, requestId, pending: true });
      setOpen(false);
      return requestId;
    },
    confirm: (requestId: number) => setFeedback((current) => current?.requestId === requestId ? { ...current, pending: false } : current),
    dismiss: (requestId: number) => setFeedback((current) => current?.requestId === requestId ? null : current),
  }), []);
  return (
    <CartFeedbackContext.Provider value={value}>
      {children}
      {feedback && createPortal(
        <CartFeedbackDialog feedback={feedback} onClose={() => setFeedback(null)} onOpenCart={() => { setFeedback(null); setOpen(true); }} />,
        document.body,
      )}
      {open && createPortal(
        <CartDrawer signedIn={false} onClose={() => setOpen(false)} />,
        document.body,
      )}
    </CartFeedbackContext.Provider>
  );
}
