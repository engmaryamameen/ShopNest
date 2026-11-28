'use client';

import { useLayoutEffect, useRef, useState } from 'react';

/** Keep category browsing inside the drawer, including per-level scroll positions. */
export function useMobileCategoryNavigation(onLevelChange?: (depth: number) => void) {
  const [path, setPath] = useState<string[]>([]);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const viewportRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const positions = useRef(new Map<string, number>());
  const navigated = useRef(false);
  const currentId = path.at(-1) ?? null;

  useLayoutEffect(() => {
    if (viewportRef.current)
      viewportRef.current.scrollTop = positions.current.get(currentId ?? 'root') ?? 0;
    if (navigated.current) headingRef.current?.focus({ preventScroll: true });
  }, [currentId]);

  function change(nextPath: string[], nextDirection: 'forward' | 'back') {
    positions.current.set(currentId ?? 'root', viewportRef.current?.scrollTop ?? 0);
    navigated.current = true;
    setDirection(nextDirection);
    setPath(nextPath);
    onLevelChange?.(nextPath.length);
  }

  return {
    path,
    currentId,
    direction,
    viewportRef,
    headingRef,
    forward: (id: string) => change([...path, id], 'forward'),
    back: () => change(path.slice(0, -1), 'back'),
  };
}
