'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { CategoryNode } from '@/lib/category-tree';
import type { CategoryDrag } from './category-workspace.types';
import {
  indexCategories,
  reorderSiblingIds,
  sortCategorySiblings,
  type CategorySort,
} from './category-workspace-model';
import { useCategoryFilters, type CategoryFilter } from './use-category-filters';
import { useCategoryView } from './use-category-view';

export function useCategoryWorkspace(categories: CategoryNode[], initialCategoryId?: string) {
  const router = useRouter();
  const [items, setItems] = useState(categories);
  useEffect(() => setItems(categories), [categories]);
  const tree = useMemo(() => indexCategories(items), [items]);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => initialCategoryId ?? tree.roots[0]?.id ?? null,
  );
  const selected = (selectedId ? tree.lineage.get(selectedId)?.[0] : null) ?? tree.roots[0];
  const [visibility, setVisibility] = useState<CategoryFilter>('all');
  const { matching, hasMatching } = useCategoryFilters(tree, visibility);
  const { view, setView } = useCategoryView(initialCategoryId);
  const [sort, setSort] = useState<CategorySort>('display');
  const [browseId, setBrowseId] = useState<string | null>(() =>
    initialCategoryId ? (tree.lineage.get(initialCategoryId)?.[0]?.id ?? null) : null,
  );
  const browseCategory = tree.byId.get(browseId ?? '');
  const currentCategory = browseCategory ?? selected;
  const filtering = visibility !== 'all';
  const sortCategories = (nodes: CategoryNode[]) => sortCategorySiblings(nodes, sort);
  function leaveSearchResult() {
    if (initialCategoryId) router.replace('/admin/categories', { scroll: false });
  }
  const [expanded, setExpanded] = useState<Set<string>>(
    () =>
      new Set(
        (tree.lineage.get(initialCategoryId ?? '') ?? []).slice(0, -1).map((item) => item.id),
      ),
  );
  const [highlight, setHighlight] = useState<string | null>(() =>
    tree.byId.get(initialCategoryId ?? '')?.parentId ? (initialCategoryId ?? null) : null,
  );
  const previousSelection = useRef(initialCategoryId);
  useEffect(() => {
    if (previousSelection.current === initialCategoryId) return;
    previousSelection.current = initialCategoryId;
    if (!initialCategoryId || !tree.byId.has(initialCategoryId)) return;
    setSelectedId(initialCategoryId);
    setBrowseId(tree.lineage.get(initialCategoryId)?.[0]?.id ?? null);
    setExpanded(
      (current) =>
        new Set([
          ...current,
          ...(tree.lineage.get(initialCategoryId) ?? []).slice(0, -1).map((item) => item.id),
        ]),
    );
    setVisibility('all');
    setHighlight(tree.byId.get(initialCategoryId)?.parentId ? initialCategoryId : null);
  }, [initialCategoryId, tree]);
  const [editor, setEditor] = useState<{
    category: CategoryNode | null;
    parent: string;
    focusParent?: boolean;
  } | null>(null);
  const [deleting, setDeleting] = useState<CategoryNode | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const [deleteClosing, setDeleteClosing] = useState(false);
  const [pending, setPending] = useState<Set<string>>(() => new Set());
  const [dragSource, setDragSource] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    title: string;
    message: string;
    tone: 'success' | 'error';
    version: number;
  } | null>(null);
  useEffect(() => {
    if (!highlight) return;
    const timer = window.setTimeout(() => {
      const row = document.getElementById(`category-row-${highlight}`);
      row?.scrollIntoView({
        block: 'nearest',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
      row?.querySelector<HTMLButtonElement>('[data-category-name]')?.focus({ preventScroll: true });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [highlight, view]);
  const counts = tree.counts;
  const descendants = currentCategory ? tree.descendants(currentCategory.id) : [];
  const expandable = descendants.filter((item) => (counts.get(item.id) ?? 0) > 0);
  const allExpanded = expandable.length > 0 && expandable.every((item) => expanded.has(item.id));
  const direct = sortCategories(
    (currentCategory ? (tree.children.get(currentCategory.id) ?? []) : []).filter((item) =>
      hasMatching.get(item.id),
    ),
  );
  const gridCategories = direct;
  const matchCount = descendants.filter((item) => matching.has(item.id)).length;
  useEffect(() => {
    if (!filtering) return;
    const ancestors = [...matching].flatMap((id) =>
      (tree.lineage.get(id) ?? [])
        .slice(0, -1)
        .filter((item) => !matching.has(item.id))
        .map((item) => item.id),
    );
    setExpanded((current) => new Set([...current, ...ancestors]));
  }, [filtering, matching, tree]);
  function navigate(id: string) {
    leaveSearchResult();
    setSelectedId(id);
    setBrowseId(id);
    setHighlight(null);
  }
  function browse(id: string | null) {
    if (id) navigate(id);
    else setBrowseId(selected?.id ?? null);
  }
  function notify(title: string, message: string, tone: 'success' | 'error' = 'success') {
    setNotice((current) => ({ title, message, tone, version: (current?.version ?? 0) + 1 }));
  }
  function markPending(ids: string[], active: boolean) {
    setPending((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (active) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }
  function mergeSaved(saved: CategoryNode[]) {
    const updates = new Map(saved.map((item) => [item.id, item]));
    setItems((current) =>
      current.map((item) => (updates.has(item.id) ? { ...item, ...updates.get(item.id) } : item)),
    );
  }
  function edit(category: CategoryNode, focusParent = false) {
    leaveSearchResult();
    setNotice(null);
    setEditor({ category, parent: category.parentId ?? '', focusParent });
  }
  function add(parent = '') {
    setNotice(null);
    setEditor({ category: null, parent });
  }
  function toggleExpanded(id: string) {
    leaveSearchResult();
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  async function setVisible(category: CategoryNode, active: boolean) {
    if (pending.has(category.id)) return;
    markPending([category.id], true);
    try {
      const saved = await api.adminUpdateCategory(category.id, { isActive: active });
      mergeSaved([saved]);
      notify(
        active ? 'Category visible' : 'Category hidden',
        active
          ? `${category.name} is visible in your store.`
          : `${category.name}${counts.get(category.id) ? ' and its subcategories are' : ' is'} hidden from store navigation.`,
      );
      router.refresh();
    } catch (error) {
      notify(
        'Visibility could not be updated',
        error instanceof Error ? error.message : 'Try again in a moment.',
        'error',
      );
    } finally {
      markPending([category.id], false);
    }
  }
  async function persistOrder(category: CategoryNode, ids: string[]) {
    if (ids.some((id) => pending.has(id))) return;
    markPending(ids, true);
    try {
      const saved = await api.adminReorderCategories({
        parentId: category.parentId ?? null,
        categoryIds: ids,
      });
      mergeSaved(saved);
      notify('Category order saved', 'The display order has been updated.');
      router.refresh();
    } catch (error) {
      notify(
        'Category order could not be saved',
        error instanceof Error ? error.message : 'Try again in a moment.',
        'error',
      );
      if (error instanceof Error && 'status' in error && error.status === 409) router.refresh();
    } finally {
      markPending(ids, false);
    }
  }
  function move(category: CategoryNode, delta: number) {
    if (sort !== 'display') return;
    const siblings = tree.children.get(category.parentId ?? '') ?? [];
    const index = siblings.findIndex((item) => item.id === category.id);
    const target = siblings[index + delta];
    if (!target) return;
    const ids = reorderSiblingIds(siblings, category.id, target.id);
    if (ids) void persistOrder(category, ids);
  }
  const drag: CategoryDrag = {
    source: dragSource,
    target: dragTarget,
    start(id, event) {
      if (pending.has(id) || sort !== 'display') {
        event.preventDefault();
        return;
      }
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', id);
      setDragSource(id);
    },
    over(id, event) {
      const source = tree.byId.get(dragSource ?? '');
      const target = tree.byId.get(id);
      if (
        source &&
        target &&
        source.id !== target.id &&
        (source.parentId ?? null) === (target.parentId ?? null) &&
        !pending.has(target.id)
      ) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setDragTarget(id);
      }
    },
    drop(id, event) {
      event.preventDefault();
      const source = tree.byId.get(dragSource ?? event.dataTransfer.getData('text/plain'));
      const target = tree.byId.get(id);
      if (source && target && (source.parentId ?? null) === (target.parentId ?? null)) {
        const order = reorderSiblingIds(
          tree.children.get(source.parentId ?? '') ?? [],
          source.id,
          target.id,
        );
        if (order) void persistOrder(source, order);
      }
      setDragSource(null);
      setDragTarget(null);
    },
    end() {
      setDragSource(null);
      setDragTarget(null);
    },
  };
  async function remove() {
    if (!deleting || deletePending) return;
    setDeletePending(true);
    try {
      await api.adminDeleteCategory(deleting.id);
      setItems((current) => current.filter((item) => item.id !== deleting.id));
      if (selectedId === deleting.id)
        setSelectedId(
          deleting.parentId ?? tree.roots.find((item) => item.id !== deleting.id)?.id ?? null,
        );
      if (browseId === deleting.id) setBrowseId(deleting.parentId ?? null);
      notify('Category deleted', `${deleting.name} was deleted.`);
      setDeleteClosing(true);
      router.refresh();
    } catch (error) {
      notify(
        'Category could not be deleted',
        error instanceof Error ? error.message : 'Try again in a moment.',
        'error',
      );
    } finally {
      setDeletePending(false);
    }
  }

  const empty = direct.length === 0;
  function changeVisibilityFilter(value: CategoryFilter) {
    leaveSearchResult();
    setVisibility(value);
  }
  function toggleAll() {
    leaveSearchResult();
    setExpanded((current) => {
      const next = new Set(current);
      for (const item of expandable) {
        if (allExpanded) next.delete(item.id);
        else next.add(item.id);
      }
      return next;
    });
  }
  function startDelete(category: CategoryNode) {
    setNotice(null);
    setDeleteClosing(false);
    setDeleting(category);
  }
  function finishDelete() {
    setDeleting(null);
    setDeleteClosing(false);
  }
  function saved(category: CategoryNode, created: boolean) {
    if (created) {
      setItems((current) => [...current, category]);
      const lineage = category.parentId ? (tree.lineage.get(category.parentId) ?? []) : [];
      setSelectedId(lineage[0]?.id ?? category.id);
      setBrowseId(category.parentId ?? null);
      setExpanded((current) => new Set([...current, ...lineage.map((item) => item.id)]));
      setHighlight(category.parentId ? category.id : null);
    } else mergeSaved([category]);
    notify(
      created ? 'Category created' : 'Category updated',
      `${category.name} ${created ? 'is ready.' : 'has been saved.'}`,
    );
    router.refresh();
  }
  function clearFilters() {
    setVisibility('all');
  }
  return {
    items,
    view,
    setView: (value: Parameters<typeof setView>[0]) => {
      leaveSearchResult();
      setView(value);
    },
    browseCategory,
    currentCategory,
    sort,
    setSort: (value: CategorySort) => {
      leaveSearchResult();
      setSort(value);
    },
    sortCategories,
    browse,
    gridCategories,
    filtering,
    tree,
    selected,
    counts,
    visibility,
    expanded,
    highlight,
    editor,
    deleting,
    deletePending,
    deleteClosing,
    pending,
    notice,
    expandable,
    allExpanded,
    hasMatching,
    matchCount,
    direct,
    empty,
    matchesFilter: (category: CategoryNode) => matching.has(category.id),
    navigate,
    edit,
    add,
    toggleExpanded,
    setVisible,
    move,
    drag,
    remove,
    changeVisibilityFilter,
    toggleAll,
    startDelete,
    finishDelete,
    saved,
    clearFilters,
    closeEditor: () => setEditor(null),
    cancelDelete: () => setDeleteClosing(true),
  };
}
export type CategoryWorkspace = ReturnType<typeof useCategoryWorkspace>;
