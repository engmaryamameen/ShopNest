import type { CategoryNode } from '@/lib/category-tree';

export const compareCategories = (a: CategoryNode, b: CategoryNode) =>
  (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name);

export type CategorySort = 'display' | 'name-asc' | 'name-desc';
export function sortCategorySiblings(categories: CategoryNode[], sort: CategorySort) {
  return [...categories].sort(
    sort === 'display'
      ? compareCategories
      : (a, b) => (sort === 'name-desc' ? -1 : 1) * a.name.localeCompare(b.name),
  );
}

export function indexCategories(categories: CategoryNode[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const children = new Map<string, CategoryNode[]>();
  const lineage = new Map<string, CategoryNode[]>();
  const visible = new Map<string, boolean>();
  for (const category of categories) {
    const key = category.parentId ?? '';
    const siblings = children.get(key) ?? [];
    siblings.push(category);
    children.set(key, siblings);
    const ancestors: CategoryNode[] = [];
    const seen = new Set<string>();
    let current: CategoryNode | undefined = category;
    while (current && !seen.has(current.id)) {
      ancestors.push(current);
      seen.add(current.id);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
    ancestors.reverse();
    lineage.set(category.id, ancestors);
    visible.set(
      category.id,
      ancestors.every((item) => item.isActive !== false),
    );
  }
  for (const siblings of children.values()) siblings.sort(compareCategories);
  const productCounts = new Map(categories.map((category) => [category.id, 0]));
  for (const category of categories) {
    const count = category.directProductCount ?? 0;
    for (const ancestor of lineage.get(category.id) ?? []) {
      productCounts.set(ancestor.id, (productCounts.get(ancestor.id) ?? 0) + count);
    }
  }
  function descendants(id: string): CategoryNode[] {
    const result: CategoryNode[] = [];
    const seen = new Set([id]);
    const pending = [...(children.get(id) ?? [])];
    for (let index = 0; index < pending.length; index++) {
      const item = pending[index];
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      result.push(item);
      pending.push(...(children.get(item.id) ?? []));
    }
    return result;
  }
  return {
    byId,
    children,
    lineage,
    visible,
    productCounts,
    descendants,
    roots: children.get('') ?? [],
    counts: new Map(Array.from(children, ([id, nodes]) => [id, nodes.length])),
  };
}

export function reorderSiblingIds(siblings: CategoryNode[], sourceId: string, targetId: string) {
  const ids = siblings.map((item) => item.id);
  const source = ids.indexOf(sourceId);
  const target = ids.indexOf(targetId);
  if (source < 0 || target < 0 || source === target) return null;
  ids.splice(source, 1);
  ids.splice(target, 0, sourceId);
  return ids;
}
