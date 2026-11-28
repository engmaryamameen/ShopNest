'use client';

import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { usePathname } from 'next/navigation';

export const HERO_ROTATION_DELAY_MS = 5000;

/** Pause background campaigns while an account overlay is open. */
export function useHeroCarousel(slideCount: number) {
  const pathname = usePathname();
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [selectionVersion, setSelectionVersion] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setPageVisible(document.visibilityState !== 'hidden');
    updateMotion();
    updateVisibility();
    media.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      media.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (
      slideCount < 2 ||
      pathname !== '/' ||
      userPaused ||
      hoverPaused ||
      focusPaused ||
      reducedMotion ||
      !pageVisible
    )
      return;
    const timer = window.setTimeout(() => {
      setActiveIndex((current) => {
        const next = (current + 1) % slideCount;
        return loaded.has(next) ? next : current;
      });
    }, HERO_ROTATION_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [
    activeIndex,
    selectionVersion,
    slideCount,
    pathname,
    userPaused,
    hoverPaused,
    focusPaused,
    reducedMotion,
    pageVisible,
    loaded,
  ]);

  const selectSlide = useCallback(
    (index: number) => {
      if (!slideCount) return;
      setActiveIndex(((index % slideCount) + slideCount) % slideCount);
      setSelectionVersion((version) => version + 1);
    },
    [slideCount],
  );

  const markLoaded = useCallback((index: number) => {
    setLoaded((current) => (current.has(index) ? current : new Set([...current, index])));
  }, []);

  function onTouchStart(event: TouchEvent<HTMLElement>) {
    touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  }
  function onTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const x = event.changedTouches[0].clientX - start.x;
    const y = event.changedTouches[0].clientY - start.y;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y)) selectSlide(activeIndex + (x < 0 ? 1 : -1));
  }

  return {
    activeIndex,
    userPaused,
    reducedMotion,
    selectSlide,
    markLoaded,
    setHoverPaused,
    setFocusPaused,
    onTouchStart,
    onTouchEnd,
    onTouchCancel: () => {
      touchStart.current = null;
    },
    toggleAutoplay: () => {
      setUserPaused((paused) => !paused);
      setFocusPaused(false);
    },
  };
}
