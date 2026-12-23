'use client';

import { useLayoutEffect } from 'react';
import { lockPageScroll } from '@/lib/page-scroll-lock';

/**
 * Locks page scroll while `active` (e.g. the mobile drawer is open) and
 * Shares the dialog lock so overlapping panels cannot leave the page locked.
 */
export function useBodyScrollLock(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    return lockPageScroll(document);
  }, [active]);
}
