'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';

import { ChevronRightIcon } from '@/assets/icons';
import { HorizontalFadeScroll } from '@/components/shared/horizontal-fade-effect';
import type { HeaderCategory } from '@/components/shop/nav/types';
import { CategoryIcon } from '@/lib/category-icons';

function formatCategoryName(name: string) {
  return name.trim().split(/[-_\s]+/).filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export function CategoryBrowser({ categories: allCategories }: { categories: HeaderCategory[] }) {
  const categories = allCategories.filter(
    (category) => !category.parentId && category.isActive !== false,
  );
  const railRef = useRef<HTMLDivElement>(null);
  const [showAll, setShowAll] = useState(false);

  if (categories.length === 0) return null;

  return (
    <section aria-labelledby="category-browser-title" className="group/categories mx-auto w-full min-w-0 max-w-[1376px]">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100">
        <h2 id="category-browser-title" className="-mb-px border-b-2 border-[var(--shopnest-action)] pb-3 text-lg font-semibold leading-7 text-slate-600 sm:text-xl">
          Shop from <span className="text-[var(--shopnest-action)]">top categories</span>
        </h2>
        <button
          type="button"
          aria-expanded={showAll}
          aria-controls="homepage-categories"
          onClick={() => setShowAll((value) => !value)}
          className="-mr-1 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm px-1 text-xs font-medium text-slate-700 transition-[color,opacity] duration-200 hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none sm:text-sm lg:pointer-events-none lg:opacity-0 lg:group-hover/categories:pointer-events-auto lg:group-hover/categories:opacity-100 lg:group-focus-within/categories:pointer-events-auto lg:group-focus-within/categories:opacity-100"
        >
          {showAll ? 'Show less' : 'View all'}
          <ChevronRightIcon className={`size-4 text-[var(--shopnest-action)] transition-transform motion-reduce:transition-none ${showAll ? '-rotate-90' : ''}`} />
        </button>
      </header>

      <HorizontalFadeScroll
        id="homepage-categories"
        scrollRef={railRef}
        fadeSize="compact"
        className="mt-5"
        viewportClassName={showAll
          ? 'grid grid-cols-3 gap-x-2 gap-y-6 px-1 py-1 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7'
          : 'grid auto-cols-[120px] grid-flow-col gap-2 overflow-x-auto overscroll-x-contain scroll-smooth snap-x snap-proximity px-1 py-1 motion-reduce:scroll-auto sm:auto-cols-[145px] sm:gap-3 lg:auto-cols-[minmax(145px,1fr)]'}
      >
        {categories.map((category, index) => (
          <Link
            key={category.id}
            href={`/shop?category=${encodeURIComponent(category.slug)}`}
            aria-label={`Browse ${formatCategoryName(category.name)}`}
            className="group flex min-w-0 snap-start flex-col items-center gap-3 rounded-sm text-center text-sm leading-5 text-slate-800 transition-colors duration-300 ease-out hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none"
          >
            <span className="grid size-[100px] shrink-0 place-items-center rounded-full bg-[#f4f4f4] shadow-[0_0_0_1px_transparent,0_5px_12px_rgba(23,60,81,0)] transition-[box-shadow,transform] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:shadow-[0_0_0_1px_var(--shopnest-action),0_5px_12px_rgba(23,60,81,0.12)] group-focus-visible:shadow-[0_0_0_1px_var(--shopnest-action)] motion-reduce:transform-none motion-reduce:transition-none sm:size-28">
              <CategoryIcon slug={category.slug} name={category.name} priority={index < 7} imageUrl={category.imageUrl} />
            </span>
            <span className="max-w-[145px]">{formatCategoryName(category.name)}</span>
          </Link>
        ))}
      </HorizontalFadeScroll>

    </section>
  );
}
