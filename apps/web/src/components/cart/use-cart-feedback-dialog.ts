'use client';

import { useEffect, useRef, useState } from 'react';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';

export function useCartFeedbackDialog(onClose: () => void) {
  const dialog = usePreviewDialog();
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function close() {
    if (timer.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }
    setClosing(true);
    timer.current = setTimeout(onClose, 180);
  }

  return { dialog, closing, close };
}
