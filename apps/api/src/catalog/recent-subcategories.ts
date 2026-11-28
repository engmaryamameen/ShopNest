type Category = {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  isActive: boolean;
};

type ProductGroup = { categoryId: string; _max: { createdAt: Date | null } };

/** Rank direct subcategories by the newest eligible product in their active subtree. */
export function rankRecentSubcategories(categories: Category[], groups: ProductGroup[]) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const latest = new Map<string, Date>();

  for (const group of groups) {
    const date = group._max.createdAt;
    let current = byId.get(group.categoryId);
    const visited = new Set<string>();
    if (!date) continue;

    while (current && current.isActive && current.parentId && !visited.has(current.id)) {
      visited.add(current.id);
      const parent = byId.get(current.parentId);
      if (!parent?.isActive) break;
      if (parent.parentId === null) {
        const existing = latest.get(current.id);
        if (!existing || date > existing) latest.set(current.id, date);
        break;
      }
      current = parent;
    }
  }

  return [...latest.entries()]
    .map(([id, latestProductAt]) => {
      const category = byId.get(id)!;
      return { id: category.id, name: category.name, slug: category.slug, latestProductAt };
    })
    .sort((a, b) => b.latestProductAt.getTime() - a.latestProductAt.getTime() || a.slug.localeCompare(b.slug));
}
