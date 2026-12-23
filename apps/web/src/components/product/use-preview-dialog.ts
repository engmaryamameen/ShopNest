'use client';

import { useEffect, useRef } from 'react';
import { lockPageScroll } from '@/lib/page-scroll-lock';

export function usePreviewDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const unlock = lockPageScroll(document);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      unlock();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    element?.addEventListener('close', release);
    element?.showModal();
    return () => {
      element?.removeEventListener('close', release);
      element?.close();
      release();
    };
  }, []);
  return dialog;
}
