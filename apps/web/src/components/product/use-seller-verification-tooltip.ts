'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/** Keep the pointer anchored to its badge without overflowing cards or the viewport. */
export function useSellerVerificationTooltip(open: boolean) {
  const anchor = useRef<HTMLButtonElement>(null);
  const tooltip = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    arrow: number;
    above: boolean;
    host: HTMLElement;
  } | null>(null);
  useLayoutEffect(() => {
    if (!open || !anchor.current) return;
    const host = anchor.current.closest<HTMLDialogElement>('dialog[open]') ?? document.body;
    const measure = () => {
      if (!anchor.current) return;
      const rect = anchor.current.getBoundingClientRect();
      const boundary =
        host === document.body
          ? { left: 0, top: 0, right: document.documentElement.clientWidth }
          : host.getBoundingClientRect();
      const width =
        tooltip.current?.offsetWidth || Math.min(220, boundary.right - boundary.left - 24);
      const height = tooltip.current?.offsetHeight || 48;
      const center = rect.left + rect.width / 2;
      const left = Math.max(
        boundary.left + 12,
        Math.min(center - width / 2, boundary.right - width - 12),
      );
      const above = rect.top - height - 10 >= boundary.top + 8;
      const top = above ? rect.top - 10 : rect.bottom + 10;
      setPosition({
        left: left - boundary.left + (host === document.body ? 0 : host.scrollLeft),
        top: top - boundary.top + (host === document.body ? 0 : host.scrollTop),
        arrow: Math.max(12, Math.min(width - 12, center - left)),
        above,
        host,
      });
    };
    measure();
    window.addEventListener('resize', measure);
    document.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      document.removeEventListener('scroll', measure, true);
    };
  }, [open, position?.host]);
  return { anchor, tooltip, position };
}
