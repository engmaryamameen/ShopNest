'use client';

import type { ReactNode } from 'react';
import type { CategoryDrag } from './category-workspace.types';
import { categoryFocus } from './category-workspace.styles';
import { ChevronRightIcon } from '@/assets/icons';
import { AdminSelect } from '@/components/ui/admin-form';
import { AdminReveal } from '@/components/ui/admin-reveal';
import { GripIcon } from '@/components/ui/icons/grip-icon';
import { FolderIcon } from '@/components/ui/icons/folder-icon';
import type { CategoryNode } from '@/lib/category-tree';
import { CategoryThumbnail } from './category-thumbnail';

function DragHandle({
  category,
  drag,
  disabled = false,
}: {
  category: CategoryNode;
  drag: CategoryDrag;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      draggable={!disabled}
      disabled={disabled}
      aria-label={`Drag to reorder ${category.name}`}
      title="Drag to reorder. Move up and down are also available in Actions."
      onDragStart={(event) => drag.start(category.id, event)}
      onDragEnd={drag.end}
      className={`hidden h-8 w-4 shrink-0 cursor-grab place-items-center rounded text-slate-400 transition-opacity hover:text-slate-600 active:cursor-grabbing disabled:cursor-default motion-reduce:transition-none sm:grid ${drag.source === category.id ? 'opacity-100' : 'opacity-0 group-hover/category:opacity-100 group-focus-within/category:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100'} ${categoryFocus}`}
    >
      <GripIcon className="h-4 w-3" />
    </button>
  );
}
export function MainCategoryNavigation({
  roots,
  selectedId,
  counts,
  onNavigate,
  drag,
  pending,
  canReorder = true,
}: {
  roots: CategoryNode[];
  selectedId?: string;
  counts: Map<string, number>;
  onNavigate: (id: string) => void;
  drag: CategoryDrag;
  pending: Set<string>;
  canReorder?: boolean;
}) {
  return (
    <>
      <div className="border-b border-[#e8edf1] p-4 lg:hidden">
        <label
          htmlFor="main-category-browser"
          className="mb-2 block text-xs font-medium text-slate-500"
        >
          Main category
        </label>
        <AdminSelect
          id="main-category-browser"
          searchable
          value={selectedId ?? ''}
          onChange={onNavigate}
          options={roots.map((item) => ({ value: item.id, label: item.name }))}
        />
      </div>
      <nav
        aria-label="Main categories"
        className="hidden min-w-0 rounded-l-xl border-r border-[#e8edf1] bg-white p-3 lg:block"
      >
        <div className="mb-2 flex items-center justify-between px-2 pt-1 pb-2">
          <h2 className="text-xs font-medium text-slate-500">Main categories</h2>
          <span className="text-xs text-slate-500">{roots.length}</span>
        </div>
        <ul className="space-y-1">
          {roots.map((category) => (
            <li
              key={category.id}
              onDragOver={(event) => drag.over(category.id, event)}
              onDrop={(event) => drag.drop(category.id, event)}
              className={`group/category flex h-[52px] items-center gap-1 rounded-lg px-1 transition-colors ${drag.target === category.id ? 'bg-sky-50 ring-1 ring-[#0077b6]' : selectedId === category.id ? 'bg-[#eaf4fa]' : 'hover:bg-slate-50'}`}
            >
              <DragHandle
                category={category}
                drag={drag}
                disabled={pending.has(category.id) || roots.length < 2 || !canReorder}
              />
              <button
                type="button"
                onClick={() => onNavigate(category.id)}
                aria-current={selectedId === category.id ? 'true' : undefined}
                className={`flex min-h-[50px] min-w-0 flex-1 items-center gap-2 rounded-lg pr-2 text-left ${categoryFocus} ${selectedId === category.id ? 'text-[#0077b6]' : 'text-slate-700'}`}
              >
                <CategoryThumbnail url={category.imageUrl} className="size-9" />
                <span className="min-w-0 flex-1 text-[13px] leading-5 font-medium">
                  {category.name}
                  {category.isActive === false && (
                    <span className="block text-[11px] font-normal text-slate-500">Hidden</span>
                  )}
                </span>
                <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                  {counts.get(category.id) ?? 0}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
export function CategoryTreeItem({
  category,
  childCount,
  totalChildCount,
  productCount,
  open,
  onOpen,
  actions,
  children,
  visible,
  parentHidden,
  pending,
  drag,
  canDrag,
  contextOnly = false,
  highlight = false,
}: {
  category: CategoryNode;
  childCount: number;
  totalChildCount: number;
  productCount: number;
  open: boolean;
  onOpen: () => void;
  actions: ReactNode;
  children?: ReactNode;
  visible: boolean;
  parentHidden: boolean;
  pending: boolean;
  drag: CategoryDrag;
  canDrag: boolean;
  contextOnly?: boolean;
  highlight?: boolean;
}) {
  return (
    <li id={`category-row-${category.id}`}>
      <div
        onDragOver={(event) => drag.over(category.id, event)}
        onDrop={(event) => drag.drop(category.id, event)}
        aria-busy={pending || undefined}
        className={`group/category grid h-14 grid-cols-[minmax(0,1fr)_44px_58px_32px] items-center gap-2 border-b px-3 sm:grid-cols-[minmax(0,1fr)_72px_72px_32px] sm:px-4 ${drag.target === category.id ? 'border-[#0077b6] bg-sky-50' : highlight ? 'border-[#dcebf4] bg-sky-50/60' : 'border-slate-200/70 hover:bg-slate-50/80'} ${pending ? 'opacity-60' : ''}`}
      >
        <div className="flex min-w-0 items-center gap-1">
          <DragHandle category={category} drag={drag} disabled={pending || !canDrag} />
          <button
            data-category-name
            type="button"
            aria-label={
              childCount
                ? `${open ? 'Collapse' : 'Expand'} ${category.name}`
                : `Edit ${category.name}`
            }
            aria-expanded={childCount > 0 ? open : undefined}
            onClick={onOpen}
            className={`flex min-w-0 flex-1 items-center gap-2 rounded-md py-1 text-left ${categoryFocus}`}
          >
            {childCount > 0 ? (
              <ChevronRightIcon
                className={`size-3.5 shrink-0 text-slate-400 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
              />
            ) : (
              <span className="w-3.5 shrink-0" />
            )}
            {category.imageUrl ? (
              <CategoryThumbnail url={category.imageUrl} className="size-8" />
            ) : (
              <FolderIcon className="hidden size-4 shrink-0 text-slate-400 sm:block" />
            )}
            <span className="min-w-0">
              <span
                className={`block truncate text-[13px] leading-5 font-medium ${contextOnly ? 'text-slate-500' : 'text-slate-800'}`}
                title={category.name}
              >
                {category.name}
              </span>
              <span className="block truncate text-[11px] leading-4 text-slate-500">
                {contextOnly
                  ? 'Contains matching categories'
                  : totalChildCount
                    ? `${totalChildCount} ${totalChildCount === 1 ? 'subcategory' : 'subcategories'}`
                    : parentHidden
                      ? 'Parent hidden'
                      : ''}
              </span>
            </span>
          </button>
        </div>
        <span
          aria-label={`${productCount} products in ${category.name}, including subcategories`}
          title={`${productCount} products including subcategories (${category.directProductCount ?? 0} directly assigned). Includes drafts and archived products.`}
          className="text-center text-xs tabular-nums text-slate-600"
        >
          {productCount.toLocaleString()}
        </span>
        <div
          className="flex justify-center"
          title={
            parentHidden ? 'Activate the parent category to make this category visible.' : undefined
          }
        >
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <span
              aria-hidden="true"
              className={`size-1.5 shrink-0 rounded-full ${visible ? 'bg-emerald-500' : 'bg-slate-400'}`}
            />
            {visible ? 'Visible' : 'Hidden'}
          </span>
        </div>
        {actions}
      </div>
      {children && (
        <AdminReveal open={open}>
          <div className="ml-4 border-l border-slate-200 bg-slate-50/50">
            <ul aria-label={`Subcategories of ${category.name}`}>{children}</ul>
          </div>
        </AdminReveal>
      )}
    </li>
  );
}
