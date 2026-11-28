import Link from 'next/link';
import type { PointerEvent, ReactNode } from 'react';
import { ChevronRightIcon } from '@/assets/icons';
import type { HeaderCategory } from '@/components/shop/nav/types';

const focusClass =
  'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--shopnest-action)]';

/** Render exactly one level: descendants are requested by hover, click, or Arrow Right. */
export function DepartmentColumn({
  category,
  categories,
  items,
  selectedId,
  opensLeft = false,
  availableHeight,
  onChoose,
  onExpand,
  onHover,
  onLeave,
  onListScroll,
  extra,
}: {
  category: HeaderCategory;
  categories: HeaderCategory[];
  items: HeaderCategory[];
  selectedId?: string;
  opensLeft?: boolean;
  availableHeight: number;
  onChoose: () => void;
  onExpand: (id: string, trigger: HTMLButtonElement, focus: boolean) => void;
  onHover: (id: string | null, event: PointerEvent<HTMLElement>) => void;
  onLeave: () => void;
  onListScroll?: () => void;
  extra?: ReactNode;
}) {
  const showViewAll = items.length > 1;
  const rowClass = `flex min-h-9 w-full items-center justify-between gap-3 px-4 py-2 text-left text-[13px] leading-5 transition-colors duration-200 hover:bg-sky-50 hover:text-[var(--shopnest-action)] motion-reduce:transition-none ${focusClass}`;
  return (
    <div
      style={{ maxHeight: availableHeight }}
      className="flex flex-col overflow-hidden rounded-[10px] bg-white py-1.5 shadow-[0_8px_28px_rgb(15_23_42/14%)]"
    >
      {(showViewAll || extra) && (
        <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-1">
          {extra}
          {showViewAll && (
            <Link
              href={`/shop?category=${encodeURIComponent(category.slug)}`}
              aria-label={`View all ${category.name}`}
              onClick={onChoose}
              className={`ml-auto inline-flex min-h-7 items-center rounded text-xs font-medium text-[var(--shopnest-action)] hover:underline ${focusClass}`}
            >
              View all
            </Link>
          )}
        </div>
      )}
      <ul onScroll={onListScroll} className="min-h-0 overflow-y-auto overscroll-contain py-1">
        {items.map((item) => (
          <li key={item.id}>
            {categories.some((child) => child.parentId === item.id) ? (
              <button
                type="button"
                aria-label={`Open ${item.name} categories`}
                aria-expanded={selectedId === item.id}
                data-department-item
                data-category-id={item.id}
                onClick={(event) => onExpand(item.id, event.currentTarget, true)}
                onPointerEnter={(event) => onHover(item.id, event)}
                onPointerLeave={onLeave}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight') {
                    event.preventDefault();
                    onExpand(item.id, event.currentTarget, true);
                  }
                }}
                className={`${rowClass} ${selectedId === item.id ? 'bg-sky-50 text-[var(--shopnest-action)]' : 'text-slate-700'}`}
              >
                {item.name}
                <ChevronRightIcon
                  className={`size-3.5 shrink-0 text-slate-400 ${opensLeft ? 'rotate-180' : ''}`}
                />
              </button>
            ) : (
              <Link
                href={`/shop?category=${encodeURIComponent(item.slug)}`}
                data-department-item
                data-category-id={item.id}
                onClick={onChoose}
                onPointerEnter={(event) => onHover(null, event)}
                className={`${rowClass} text-slate-700`}
              >
                {item.name}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
