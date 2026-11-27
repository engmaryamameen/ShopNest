'use client';

import { useId } from 'react';
import { AdminSelect } from '@/components/ui/admin-form';
import { ResponsiveMenu } from '@/components/ui/responsive-menu';
import { FilterIcon } from '@/components/ui/icons/filter-icon';
import { CategoryViewControls } from './category-view-controls';
import { categoryFocus } from './category-workspace.styles';
import { categoryFilterLabels, type CategoryFilter } from './use-category-filters';
import type { CategorySort } from './category-workspace-model';
import type { CategoryWorkspace } from './use-category-workspace';

export function CategoryToolbar({ workspace: w }: { workspace: CategoryWorkspace }) {
  const sortId = useId();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
      <div>
        <h3 className="text-sm font-semibold text-slate-800">Subcategories</h3>
        {w.filtering && (
          <p className="mt-0.5 text-[11px] text-slate-500">
            {w.matchCount} matching {w.matchCount === 1 ? 'category' : 'categories'} in this
            collection
          </p>
        )}
      </div>
      <div className="flex max-w-full flex-wrap items-center gap-2">
        {w.currentCategory && (
          <button
            type="button"
            onClick={() => w.add(w.currentCategory.id)}
            className={`min-h-9 rounded-md px-2 text-xs font-medium text-[#0077b6] hover:bg-sky-50 ${categoryFocus}`}
          >
            + Add subcategory
          </button>
        )}
        <ResponsiveMenu
          label="Category filters"
          trigger={
            <span
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs text-slate-600 ${w.filtering ? 'border-[#8abed6] bg-[#f7fbfd]' : 'border-slate-200 bg-white'}`}
            >
              <FilterIcon className="size-4" />
              Filters
              {w.filtering && (
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[#0077b6]" />
              )}
            </span>
          }
        >
          {(close) => (
            <div className="w-60 max-w-full p-1">
              <p className="px-2 py-2 text-xs text-slate-500">
                Filter this collection and its descendants.
              </p>
              <div role="group" aria-label="Show categories">
                {(Object.entries(categoryFilterLabels) as [CategoryFilter, string][]).map(
                  ([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={w.visibility === value}
                      onClick={() => {
                        w.changeVisibilityFilter(value);
                        close();
                      }}
                      className={`flex min-h-9 w-full items-center justify-between rounded-md px-2 text-left text-sm ${categoryFocus} ${w.visibility === value ? 'bg-[#eaf4fa] text-[#0077b6]' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                      {label}
                      {w.visibility === value && <span aria-hidden="true">✓</span>}
                    </button>
                  ),
                )}
              </div>
              {w.filtering && (
                <button
                  type="button"
                  onClick={() => {
                    w.clearFilters();
                    close();
                  }}
                  className={`mt-2 min-h-9 w-full border-t border-slate-100 px-2 text-left text-xs text-slate-500 ${categoryFocus}`}
                >
                  Clear filters
                </button>
              )}
            </div>
          )}
        </ResponsiveMenu>
        <div className="w-[152px] [&>div>button]:h-9 [&>div>button]:text-xs">
          <label htmlFor={sortId} className="sr-only">
            Sort categories
          </label>
          <AdminSelect
            id={sortId}
            value={w.sort}
            onChange={(value) => w.setSort(value as CategorySort)}
            options={[
              { value: 'display', label: 'Display order' },
              { value: 'name-asc', label: 'Name: A–Z' },
              { value: 'name-desc', label: 'Name: Z–A' },
            ]}
          />
        </div>
        <CategoryViewControls view={w.view} onChange={w.setView} />
      </div>
    </div>
  );
}
