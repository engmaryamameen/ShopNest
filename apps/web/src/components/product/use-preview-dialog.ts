'use client';

import { useLayoutEffect, useRef } from 'react';
import { lockPageScroll } from '@/lib/page-scroll-lock';

export function usePreviewDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  // Open before the browser paints the newly mounted dialog, avoiding a one-frame
  // flash where modal content can appear in the document flow.
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const release = lockPageScroll(element.ownerDocument);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      release();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    const onClose = () => { if (!element.open) finish(); };
    element.addEventListener('close', onClose);
    try { if (!element.open) element.showModal(); }
    catch (error) { element.removeEventListener('close', onClose); finish(); throw error; }
    return () => {
      element.removeEventListener('close', onClose);
      if (element.open) element.close();
      finish();
    };
  }, []);
  return dialog;
}
