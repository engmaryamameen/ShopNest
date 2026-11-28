'use client';

import { useEffect, useRef } from 'react';

export function usePreviewDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    const gutter = root.style.scrollbarGutter;
    element?.showModal();
    root.style.overflow = 'hidden';
    root.style.scrollbarGutter = 'stable';
    return () => {
      element?.close();
      root.style.overflow = overflow;
      root.style.scrollbarGutter = gutter;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return dialog;
}
