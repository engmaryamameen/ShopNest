'use client';

import { ChevronRightIcon } from '@/assets/icons';
import { EditIcon } from '@/components/ui/icons/edit-icon';
import type { CategoryNode } from '@/lib/category-tree';
import { CategoryThumbnail } from './category-thumbnail';
import { CategoryActionMenu } from './category-action-menu';
import { categoryButton, categoryFocus } from './category-workspace.styles';
import type { CategoryWorkspace } from './use-category-workspace';

export function CategoryCollectionHeader({
  category,
  workspace: w,
}: {
  category: CategoryNode;
  workspace: CategoryWorkspace;
}) {
  const lineage = w.tree.lineage.get(category.id) ?? [category];
  const direct = w.counts.get(category.id) ?? 0;
  const nested = w.tree.descendants(category.id).length - direct;
  const products = w.tree.productCounts.get(category.id) ?? 0;
  const visible = w.tree.visible.get(category.id);
  return (
    <header className="border-b border-slate-200 p-4 sm:p-5">
      {lineage.length > 1 && (
        <nav
          aria-label="Category path"
          className="mb-3 flex flex-wrap items-center gap-1 text-xs text-slate-500"
        >
          {lineage.map((item, index) => (
            <span key={item.id} className="flex min-w-0 items-center gap-1">
              {index > 0 && (
                <ChevronRightIcon aria-hidden="true" className="size-3 text-slate-300" />
              )}
              {index === lineage.length - 1 ? (
                <span aria-current="page" className="px-1 font-medium text-slate-700">
                  {item.name}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => w.browse(item.id)}
                  className={`rounded px-1 py-1 hover:text-[#0077b6] ${categoryFocus}`}
                >
                  {item.name}
                </button>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <CategoryThumbnail url={category.imageUrl} label={category.name} className="size-16" />
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">{category.name}</h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${visible ? 'bg-emerald-500' : 'bg-slate-400'}`}
              />
              {visible ? 'Visible on storefront' : 'Hidden from storefront'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={`Edit ${category.name}`}
            disabled={w.pending.has(category.id)}
            onClick={() => w.edit(category)}
            className={categoryButton}
          >
            <EditIcon />
            <span className="sm:hidden">Edit</span>
            <span className="hidden sm:inline">Edit category</span>
          </button>
          <CategoryActionMenu category={category} workspace={w} />
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 sm:max-w-md sm:gap-6">
        {[
          [direct, 'Direct subcategories'],
          [nested, 'Nested categories'],
          [products, 'Products'],
        ].map(([value, label]) => (
          <div
            key={label}
            title={
              label === 'Products'
                ? 'Includes this category and all descendants, including drafts and archived products.'
                : undefined
            }
          >
            <dt className="min-h-8 text-[11px] leading-4 text-slate-500 sm:min-h-0">{label}</dt>
            <dd className="mt-0.5 text-lg leading-6 font-semibold tabular-nums text-slate-800">
              {Number(value).toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
