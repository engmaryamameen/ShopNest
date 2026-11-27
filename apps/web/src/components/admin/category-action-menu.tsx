'use client';

import { ResponsiveMenu } from '@/components/ui/responsive-menu';
import type { CategoryNode } from '@/lib/category-tree';
import type { CategoryWorkspace } from './use-category-workspace';
import { categoryMenuItem as item } from './category-workspace.styles';

export function CategoryActionMenu({
  category,
  workspace,
}: {
  category: CategoryNode;
  workspace: CategoryWorkspace;
}) {
  const siblings = workspace.tree.children.get(category.parentId ?? '') ?? [];
  const index = siblings.findIndex((node) => node.id === category.id);
  const busy = workspace.pending.has(category.id);
  const active = category.isActive !== false;
  const parentHidden = (workspace.tree.lineage.get(category.id) ?? [])
    .slice(0, -1)
    .some((item) => item.isActive === false);
  return (
    <ResponsiveMenu
      portal
      label={`Actions for ${category.name}`}
      trigger={
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-md text-xl text-slate-500 hover:bg-slate-100"
        >
          ⋯
        </span>
      }
    >
      {(close) => (
        <>
          <button
            type="button"
            disabled={busy}
            className={item}
            onClick={() => {
              close();
              workspace.edit(category);
            }}
          >
            Edit category
          </button>
          <button
            type="button"
            disabled={busy || (!active && parentHidden)}
            title={!active && parentHidden ? 'Make the parent category visible first.' : undefined}
            className={item}
            onClick={() => {
              close();
              void workspace.setVisible(category, !active);
            }}
          >
            {active ? 'Hide from storefront' : 'Show on storefront'}
          </button>
          <button
            type="button"
            className={item}
            onClick={() => {
              close();
              workspace.add(category.id);
            }}
          >
            Add subcategory
          </button>
          <button
            type="button"
            disabled={busy}
            className={item}
            onClick={() => {
              close();
              workspace.edit(category, true);
            }}
          >
            Move to category
          </button>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            disabled={index <= 0 || busy || workspace.sort !== 'display'}
            title={
              workspace.sort !== 'display'
                ? 'Choose display order to reorder categories.'
                : undefined
            }
            className={item}
            onClick={() => {
              close();
              workspace.move(category, -1);
            }}
          >
            Move up
          </button>
          <button
            type="button"
            disabled={index >= siblings.length - 1 || busy || workspace.sort !== 'display'}
            title={
              workspace.sort !== 'display'
                ? 'Choose display order to reorder categories.'
                : undefined
            }
            className={item}
            onClick={() => {
              close();
              workspace.move(category, 1);
            }}
          >
            Move down
          </button>
          <div className="my-1 border-t border-slate-100" />
          <a
            href={`/shop?category=${encodeURIComponent(category.slug)}`}
            target="_blank"
            rel="noreferrer"
            className={item}
            onClick={close}
          >
            View in store{' '}
            <span aria-hidden="true" className="ml-auto pl-4">
              ↗
            </span>
          </a>
          <button
            type="button"
            disabled={busy}
            className={`${item} text-red-700 hover:bg-red-50`}
            onClick={() => {
              close();
              workspace.startDelete(category);
            }}
          >
            Delete category
          </button>
        </>
      )}
    </ResponsiveMenu>
  );
}
