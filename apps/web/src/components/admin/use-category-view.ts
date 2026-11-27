'use client';

import { useEffect, useState } from 'react';

export type CategoryView = 'grid' | 'tree';
const preferenceKey = 'shopnest.admin.categories.view';

export function useCategoryView(focusedId?: string) {
  const [view, setView] = useState<CategoryView>('grid');
  const [loaded, setLoaded] = useState(false);
  const [focusTree, setFocusTree] = useState(!!focusedId);
  useEffect(() => {
    if (focusedId) setFocusTree(true);
  }, [focusedId]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(preferenceKey);
      if (saved === 'grid' || saved === 'tree') setView(saved);
    } catch {
      /* Browsing still works when storage is unavailable. */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(preferenceKey, view);
    } catch {
      /* Keep this session's choice. */
    }
  }, [loaded, view]);
  return {
    view: focusTree ? ('tree' as const) : view,
    setView: (next: CategoryView) => {
      setFocusTree(false);
      setView(next);
    },
  };
}
