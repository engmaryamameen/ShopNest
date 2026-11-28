'use client';

import Link from 'next/link';
import { useId, useRef } from 'react';
import { ArrowRightIcon, ChevronDownIcon } from '@/assets/icons';
import { categoryOptions } from '@/lib/category-tree';
import { HorizontalFadeScroll } from '@/components/shared/horizontal-fade-effect';
import type { HeaderCategory } from '@/components/shop/nav/types';
import { useDepartmentMenu } from './use-department-menu';
import { DepartmentColumn } from './department-column';

const focusClass =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]';
const categoryHref = (slug: string) => `/shop?category=${encodeURIComponent(slug)}`;

/** Compact, cascading desktop departments; mobile has its own drawer navigation. */
export function DepartmentNavigation({ categories }: { categories: HeaderCategory[] }) {
  const visible = categoryOptions(categories);
  const roots = visible.filter((category) => !category.parentId);
  const menu = useDepartmentMenu();
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const active = roots.find((category) => category.id === menu.activeId);
  const branch = visible.find((category) => category.id === menu.branches.at(-1));
  const items = active ? visible.filter((category) => category.parentId === active.id) : [];

  if (!roots.length) return null;
  return (
    <div
      ref={menu.rootRef}
      onPointerEnter={menu.cancelPending}
      onPointerLeave={menu.leave}
      onKeyDown={(event) => {
        if (event.key === 'Escape') menu.cancelPending();
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) menu.close();
      }}
      className="relative z-30 hidden border-b border-slate-200/70 bg-white lg:block"
    >
      <nav
        aria-label="Shop by department"
        onScrollCapture={menu.close}
        className="mx-auto max-w-[1600px] px-4 sm:px-6"
      >
        <HorizontalFadeScroll
          scrollRef={scrollRef}
          viewportClassName="flex items-center gap-3 overflow-x-auto py-3.5 sm:gap-3.5"
          className="w-full"
        >
          {roots.map((category) => {
            const expanded = menu.open && menu.activeId === category.id;
            const className = `group inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[18px] px-3.5 text-sm font-medium leading-[18px] transition-colors duration-200 ease-out hover:bg-[#008ecc] hover:text-white motion-reduce:transition-none ${expanded ? 'bg-[#008ecc] text-white' : 'bg-[#f3f9fb] text-[#222222]'} ${focusClass}`;
            return visible.some((child) => child.parentId === category.id) ? (
              <button
                key={category.id}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onPointerEnter={(event) => menu.hover(category.id, event)}
                onPointerLeave={menu.cancelPending}
                onClick={(event) => menu.toggle(category.id, event.currentTarget)}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    menu.openFromKeyboard(category.id, event.currentTarget);
                  }
                }}
                className={className}
              >
                {category.name}
                <ChevronDownIcon
                  strokeWidth={1.5}
                  className={`size-[18px] shrink-0 transition-[color,transform] duration-200 ease-out motion-reduce:transition-none group-hover:text-white ${expanded ? 'rotate-180 text-white' : 'text-[#008ecc]'}`}
                />
              </button>
            ) : (
              <Link
                key={category.id}
                href={categoryHref(category.slug)}
                onPointerEnter={menu.close}
                className={className}
              >
                {category.name}
              </Link>
            );
          })}
        </HorizontalFadeScroll>
      </nav>
      {menu.presence.mounted && active && (
        <div
          id={panelId}
          ref={menu.panelRef}
          inert={!menu.open}
          aria-hidden={!menu.open}
          aria-label={`${active.name} categories`}
          style={{ left: menu.anchor.left }}
          className={`absolute top-full w-[272px] origin-top transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${menu.presence.entered ? 'translate-y-0 scale-100 opacity-100' : 'pointer-events-none -translate-y-1 scale-[0.985] opacity-0'}`}
        >
          <DepartmentColumn
            category={active}
            categories={visible}
            items={items}
            selectedId={menu.branches[0]}
            opensLeft={menu.anchor.opensLeft}
            availableHeight={menu.anchor.availableHeight}
            onChoose={menu.close}
            onExpand={(id, trigger, focus) => menu.selectBranch(id, 0, trigger, focus)}
            onHover={(id, event) => {
              const trigger = event.currentTarget;
              menu.queueHover(
                () => (id ? menu.selectBranch(id, 0, trigger) : menu.clearBranches()),
                event,
              );
            }}
            onLeave={menu.cancelPending}
            onListScroll={menu.clearBranches}
          />
          {branch && (
            <div
              ref={menu.submenuRef}
              aria-label={`${branch.name} categories`}
              onPointerEnter={menu.cancelPending}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') {
                  event.preventDefault();
                  menu.backBranch();
                }
              }}
              style={{ top: menu.branchTop }}
              className={`absolute w-[284px] ${menu.anchor.opensLeft ? 'right-full pr-3' : 'left-full pl-3'}`}
            >
              <div
                key={branch.id}
                className="relative motion-safe:animate-[department-content-in_200ms_ease-out_both]"
              >
                <span
                  aria-hidden="true"
                  style={{ top: menu.branchPointerTop }}
                  className={`pointer-events-none absolute z-10 size-0 -translate-y-1/2 border-y-[7px] border-y-transparent ${menu.anchor.opensLeft ? '-right-2 border-l-8 border-l-white' : '-left-2 border-r-8 border-r-white'}`}
                />
                <DepartmentColumn
                  category={branch}
                  categories={visible}
                  items={visible.filter((category) => category.parentId === branch.id)}
                  availableHeight={menu.anchor.availableHeight}
                  onChoose={menu.close}
                  onExpand={(id, trigger, focus) =>
                    menu.selectBranch(id, menu.branches.length, trigger, focus)
                  }
                  onHover={(id, event) => {
                    const trigger = event.currentTarget;
                    if (id)
                      menu.queueHover(
                        () => menu.selectBranch(id, menu.branches.length, trigger),
                        event,
                      );
                  }}
                  onLeave={menu.cancelPending}
                  extra={
                    menu.branches.length > 1 ? (
                      <button
                        type="button"
                        aria-label={`Back to ${menu.branches.length > 1 ? visible.find((category) => category.id === menu.branches.at(-2))?.name : active.name}`}
                        onClick={menu.backBranch}
                        className={`inline-flex min-h-8 items-center gap-1.5 rounded text-xs text-slate-500 hover:text-[var(--shopnest-action)] ${focusClass}`}
                      >
                        <ArrowRightIcon className="size-4 rotate-180" />
                        Back
                      </button>
                    ) : undefined
                  }
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
