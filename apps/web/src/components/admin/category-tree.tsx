'use client';

import type { CategoryNode } from '@/lib/category-tree';
import type { CategoryWorkspace } from './use-category-workspace';
import { CategoryTreeItem } from './category-browser-items';
import { CategoryActionMenu } from './category-action-menu';

export function CategoryBranch({
  category,
  workspace,
  ancestors = [],
}: {
  category: CategoryNode;
  workspace: CategoryWorkspace;
  ancestors?: string[];
}) {
  if (ancestors.includes(category.id)) return null;
  const { tree, expanded } = workspace;
  const nested = workspace.sortCategories(
    (tree.children.get(category.id) ?? []).filter((item) => workspace.hasMatching.get(item.id)),
  );
  const childCount = nested.length;
  const parentHidden = (tree.lineage.get(category.id) ?? [])
    .slice(0, -1)
    .some((item) => item.isActive === false);
  return (
    <CategoryTreeItem
      category={category}
      childCount={childCount}
      totalChildCount={tree.counts.get(category.id) ?? 0}
      productCount={tree.productCounts.get(category.id) ?? 0}
      open={expanded.has(category.id)}
      onOpen={() =>
        childCount > 0 ? workspace.toggleExpanded(category.id) : workspace.edit(category)
      }
      actions={<CategoryActionMenu category={category} workspace={workspace} />}
      visible={tree.visible.get(category.id) ?? false}
      parentHidden={parentHidden}
      pending={workspace.pending.has(category.id)}
      drag={workspace.drag}
      canDrag={
        workspace.sort === 'display' &&
        (tree.children.get(category.parentId ?? '')?.length ?? 0) > 1
      }
      contextOnly={!workspace.matchesFilter(category)}
      highlight={workspace.highlight === category.id}
    >
      {nested.length > 0
        ? nested.map((item) => (
            <CategoryBranch
              key={item.id}
              category={item}
              workspace={workspace}
              ancestors={[...ancestors, category.id]}
            />
          ))
        : undefined}
    </CategoryTreeItem>
  );
}
