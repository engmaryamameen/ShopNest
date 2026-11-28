'use client';

import Link from 'next/link';
import { ArrowRightIcon, ChevronRightIcon } from '@/assets/icons';
import { categoryOptions } from '@/lib/category-tree';
import type { HeaderCategory } from './types';
import { FOCUS_RING } from './styles';
import { useMobileCategoryNavigation } from './use-mobile-category-navigation';
import { MobileMenuHome } from './mobile-menu-home';

/** Parent rows replace this pane; only final categories navigate to the catalog. */
export function MobileCategoryTree({
  categories,
  onChoose,
  onLevelChange,
}: {
  categories: HeaderCategory[];
  onChoose: () => void;
  onLevelChange?: (depth: number) => void;
}) {
  const visible = categoryOptions(categories);
  const navigation = useMobileCategoryNavigation(onLevelChange);
  const current = visible.find((category) => category.id === navigation.currentId);
  const parent = visible.find((category) => category.id === navigation.path.at(-2));
  const backLabel = parent?.name ?? 'Main menu';
  const items = visible.filter((category) => (category.parentId ?? null) === navigation.currentId);
  const rowClass = `flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-[15px] leading-[22px] text-slate-700 transition-colors duration-200 hover:bg-sky-50 hover:text-[var(--shopnest-action)] motion-reduce:transition-none ${FOCUS_RING}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      {current && (
        <button
          type="button"
          onClick={navigation.back}
          aria-label={`Back to ${backLabel}`}
          className={`flex min-h-12 shrink-0 items-center gap-3 border-b border-slate-100 px-5 text-left text-[13px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-[var(--shopnest-action)] motion-reduce:transition-none ${FOCUS_RING}`}
        >
          <ArrowRightIcon className="size-[18px] shrink-0 rotate-180" />
          {backLabel}
        </button>
      )}
      <div
        ref={navigation.viewportRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]"
      >
        <div
          key={navigation.currentId ?? 'root'}
          className={`${current ? 'px-2 pb-4 pt-4' : ''} ${navigation.direction === 'forward' ? 'motion-safe:animate-[department-level-forward_220ms_ease-out_both]' : 'motion-safe:animate-[department-level-back_220ms_ease-out_both]'}`}
        >
          {!current ? (
            <>
              <h2 ref={navigation.headingRef} tabIndex={-1} className="sr-only">
                Menu
              </h2>
              <MobileMenuHome
                categories={items}
                hasChildren={(id) => visible.some((child) => child.parentId === id)}
                onExpand={navigation.forward}
                onChoose={onChoose}
              />
            </>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between gap-3 px-3">
                <h2
                  ref={navigation.headingRef}
                  tabIndex={-1}
                  className="min-w-0 text-lg font-semibold leading-7 text-slate-900 outline-none"
                >
                  {current.name}
                </h2>
                {items.length > 1 && (
                  <Link
                    href={`/shop?category=${encodeURIComponent(current.slug)}`}
                    aria-label={`View all ${current.name}`}
                    onClick={onChoose}
                    className={`inline-flex min-h-10 shrink-0 items-center rounded text-[13px] font-medium text-[var(--shopnest-action)] transition-colors hover:underline motion-reduce:transition-none ${FOCUS_RING}`}
                  >
                    View all
                  </Link>
                )}
              </div>
              <ul className="space-y-0.5">
                {items.map((category) => (
                  <li key={category.id}>
                    {visible.some((child) => child.parentId === category.id) ? (
                      <button
                        type="button"
                        onClick={() => navigation.forward(category.id)}
                        aria-label={`Open ${category.name} categories`}
                        className={rowClass}
                      >
                        {category.name}
                        <ChevronRightIcon className="size-4 shrink-0 text-slate-400" />
                      </button>
                    ) : (
                      <Link
                        href={`/shop?category=${encodeURIComponent(category.slug)}`}
                        onClick={onChoose}
                        className={rowClass}
                      >
                        {category.name}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
