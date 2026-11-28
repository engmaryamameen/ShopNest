'use client';

import { useLayoutEffect, useState, type CSSProperties } from 'react';

/** Follow the header cart even when its position changes with scrolling or resizing. */
export function useCartFeedbackPosition() {
  const [position, setPosition] = useState({ top: 112, right: 24, maxHeight: 600 });

  useLayoutEffect(() => {
    const anchor = document.querySelector<HTMLElement>('[data-cart-preview-anchor]');
    function measure() {
      // The root's box excludes its stable scrollbar gutter; clientWidth does not
      // when a modal has temporarily hidden the page's scrollbar.
      const viewportWidth =
        document.documentElement.getBoundingClientRect().right || window.innerWidth;
      const rect = anchor?.getBoundingClientRect();
      const top = Math.max(12, Math.min((rect?.bottom ?? 100) + 12, window.innerHeight - 240));
      const right = Math.max(16, rect ? viewportWidth - rect.right : 24);
      const maxHeight = Math.max(200, window.innerHeight - top - 16);
      setPosition((previous) =>
        previous.top === top && previous.right === right && previous.maxHeight === maxHeight
          ? previous
          : { top, right, maxHeight },
      );
    }
    measure();
    // Account for the scrollbar space reserved when the native dialog opens.
    const frame = requestAnimationFrame(measure);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (anchor) observer?.observe(anchor);
    window.addEventListener('resize', measure);
    document.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      document.removeEventListener('scroll', measure, true);
    };
  }, []);

  return {
    '--cart-preview-top': `${position.top}px`,
    '--cart-preview-right': `${position.right}px`,
    '--cart-preview-height': `${position.maxHeight}px`,
  } as CSSProperties;
}
