'use client';

import { FolderIcon } from '@/components/ui/icons/folder-icon';
import { CategoryBranch } from './category-tree';
import { categoryButton, categoryFocus } from './category-workspace.styles';
import type { CategoryWorkspace } from './use-category-workspace';

export function CategoryWorkspacePanel({ workspace: w }: { workspace: CategoryWorkspace }) {
  if (w.empty)
    return (
      <div className="px-5 py-12 text-center">
        <FolderIcon className="mx-auto mb-3 size-8 text-slate-300" />
        <h3 className="text-sm font-semibold text-slate-800">
          {w.filtering
            ? 'No matching categories'
            : w.currentCategory
              ? 'No subcategories yet'
              : 'Start organizing your catalog'}
        </h3>
        <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-500">
          {w.filtering
            ? 'Try another filter for this collection.'
            : 'Add a category to organize this part of your storefront.'}
        </p>
        <button
          type="button"
          className={`${categoryButton} mt-4`}
          onClick={() => (w.filtering ? w.clearFilters() : w.add(w.currentCategory?.id ?? ''))}
        >
          {w.filtering ? 'Clear filters' : w.currentCategory ? 'Add subcategory' : 'Add category'}
        </button>
      </div>
    );
  return (
    <>
      {w.expandable.length > 0 && (
        <div className="flex items-center justify-between gap-2 px-4 py-2 sm:px-5">
          <span className="text-[11px] text-slate-500">
            {w.sort === 'display'
              ? 'Drag to reorder, or use category actions.'
              : 'Use display order to reorder categories.'}
          </span>
          <button
            type="button"
            className={`min-h-8 shrink-0 rounded-md px-2 text-xs text-slate-500 hover:bg-slate-50 ${categoryFocus}`}
            onClick={w.toggleAll}
          >
            {w.allExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      )}
      <div
        aria-hidden="true"
        className="grid grid-cols-[minmax(0,1fr)_44px_58px_32px] gap-2 border-y border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500 sm:grid-cols-[minmax(0,1fr)_72px_72px_32px] sm:px-4"
      >
        <span>Category name</span>
        <span
          className="text-center"
          title="Includes products in subcategories, drafts and archived products."
        >
          Products
        </span>
        <span className="text-center">Visibility</span>
        <span className="text-right">Actions</span>
      </div>
      <ul aria-label="Subcategories">
        {w.direct.map((category) => (
          <CategoryBranch key={category.id} category={category} workspace={w} />
        ))}
      </ul>
    </>
  );
}
