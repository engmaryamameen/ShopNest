'use client';

import { useEffect, useState } from 'react';
import { ChevronRightIcon } from '@/assets/icons';
import { FolderIcon } from '@/components/ui/icons/folder-icon';
import { CategoryThumbnail } from './category-thumbnail';
import { CategoryActionMenu } from './category-action-menu';
import { categoryButton, categoryFocus } from './category-workspace.styles';
import type { CategoryWorkspace } from './use-category-workspace';

const pageSize = 24;
export function CategoryGrid({ workspace: w }: { workspace: CategoryWorkspace }) {
  const [limit, setLimit] = useState(pageSize);
  useEffect(() => setLimit(pageSize), [w.visibility, w.currentCategory?.id, w.sort]);
  const categories = w.gridCategories;
  if (!categories.length)
    return (
      <div className="rounded-xl bg-slate-50/60 px-5 py-12 text-center">
        <FolderIcon className="mx-auto mb-3 size-8 text-slate-300" />
        <h3 className="text-sm font-semibold text-slate-800">
          {w.filtering
            ? 'No matching categories'
            : w.currentCategory
              ? 'No subcategories yet'
              : 'Start organizing your catalog'}
        </h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
          {w.filtering
            ? 'Try another category filter for this collection.'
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
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-4">
        {categories.slice(0, limit).map((category) => {
          const direct = w.counts.get(category.id) ?? 0;
          const products = w.tree.productCounts.get(category.id) ?? 0;
          const visible = w.tree.visible.get(category.id);
          const contextOnly = !w.matchesFilter(category);
          return (
            <article
              key={category.id}
              id={`category-row-${category.id}`}
              className={`group/card relative min-w-0 rounded-xl bg-white shadow-[0_2px_12px_rgb(15_23_42_/_7%)] transition-shadow duration-150 hover:shadow-[0_5px_18px_rgb(15_23_42_/_11%)] motion-reduce:transition-none ${w.highlight === category.id ? 'ring-2 ring-sky-200' : ''}`}
            >
              <button
                data-category-name
                type="button"
                aria-label={`${direct ? 'Manage' : 'Edit'} ${category.name}`}
                onClick={() => (direct ? w.browse(category.id) : w.edit(category))}
                className={`block h-full min-h-[104px] w-full rounded-xl p-4 text-left ${categoryFocus}`}
              >
                <span className="flex items-center gap-3 pr-6">
                  {category.imageUrl && (
                    <CategoryThumbnail url={category.imageUrl} className="size-10" />
                  )}
                  <span className="min-w-0">
                    <span
                      className="line-clamp-2 text-sm leading-5 font-semibold text-slate-900 transition-colors group-hover/card:text-[#0077b6] motion-reduce:transition-none"
                      title={category.name}
                    >
                      {category.name}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs leading-5 tabular-nums text-slate-500">
                      {direct > 0 && (
                        <>
                          <span>
                            {direct} {direct === 1 ? 'subcategory' : 'subcategories'}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                        </>
                      )}
                      <span title="Includes subcategories, drafts and archived products.">
                        {products.toLocaleString()} {products === 1 ? 'product' : 'products'}
                      </span>
                    </span>
                    {!visible && (
                      <span className="mt-0.5 block text-[11px] text-slate-500">
                        Hidden from storefront
                      </span>
                    )}
                  </span>
                </span>
                {contextOnly && (
                  <span className="mt-2 block text-[11px] text-slate-500">
                    Contains matching subcategories
                  </span>
                )}
                <ChevronRightIcon
                  aria-hidden="true"
                  className="absolute right-4 bottom-4 size-3.5 text-slate-300 transition-colors group-hover/card:text-[#0077b6] motion-reduce:transition-none"
                />
              </button>
              <div className="absolute top-3 right-2">
                <CategoryActionMenu category={category} workspace={w} />
              </div>
            </article>
          );
        })}
      </div>
      {categories.length > limit && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
          <span className="text-xs text-slate-500">
            Showing {limit} of {categories.length} categories
          </span>
          <button
            type="button"
            className={categoryButton}
            onClick={() => setLimit((current) => current + pageSize)}
          >
            Show more categories
          </button>
        </div>
      )}
    </>
  );
}
