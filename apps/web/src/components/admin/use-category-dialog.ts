'use client';

import { useEffect, useId, useRef, useState } from 'react';

export function useCategoryDialog({
  onRequestClose,
  busy,
  closing,
}: {
  onRequestClose?: () => void;
  busy: boolean;
  closing: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [requestedClose, setRequestedClose] = useState(false);
  const leaving = closing || requestedClose;
  useEffect(() => {
    dialog.current?.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(
      () => dialog.current?.close(),
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220,
    );
    return () => window.clearTimeout(timer);
  }, [leaving]);
  function requestClose() {
    if (busy) return;
    if (onRequestClose) onRequestClose();
    else setRequestedClose(true);
  }
  return { dialog, titleId, leaving, requestClose };
}
