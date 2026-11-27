'use client';

import { useMemo } from 'react';
import { indexCategories } from './category-workspace-model';

export type CategoryFilter = 'all' | 'active' | 'hidden' | 'empty';
export const categoryFilterLabels: Record<CategoryFilter, string> = {
  all: 'All categories',
  active: 'Visible categories',
  hidden: 'Hidden categories',
  empty: 'Empty categories',
};

export function useCategoryFilters(
  tree: ReturnType<typeof indexCategories>,
  filter: CategoryFilter,
) {
  return useMemo(() => {
    const matching = new Set<string>();
    const hasMatching = new Map<string, boolean>();
    for (const category of tree.byId.values()) {
      const visible = tree.visible.get(category.id);
      if (filter === 'active' && !visible) continue;
      if (filter === 'hidden' && visible) continue;
      if (filter === 'empty' && (tree.productCounts.get(category.id) ?? 0) !== 0) continue;
      matching.add(category.id);
      for (const ancestor of tree.lineage.get(category.id) ?? [category])
        hasMatching.set(ancestor.id, true);
    }
    return { matching, hasMatching };
  }, [tree, filter]);
}
