'use client';

import { useEffect, useRef, useState } from 'react';
import { CategoryIcon } from '@/lib/category-icons';
import { categoryLineage, findCategory, type CategoryNode } from '@/lib/category-tree';

function CategoryRow({ items, level, selectedIds, onToggle, onClear }: { items: CategoryNode[]; level: number; selectedIds: Set<string>; onToggle: (category: CategoryNode) => void; onClear?: () => void }) {
  const row = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const itemKey = items.map((item) => item.id).join(',');
  useEffect(() => {
    const container = row.current;
    const button = container?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!container || !button) return;
    const bounds = container.getBoundingClientRect();
    const buttonBounds = button.getBoundingClientRect();
    if (buttonBounds.left < bounds.left) container.scrollLeft -= bounds.left - buttonBounds.left;
    else if (buttonBounds.right > bounds.right) container.scrollLeft += buttonBounds.right - bounds.right;
  }, []);
  useEffect(() => {
    const container = row.current;
    if (!container) return;
    const measure = () => setEdges({ left: container.scrollLeft > 1, right: container.scrollLeft + container.clientWidth < container.scrollWidth - 1 });
    measure();
    container.addEventListener('scroll', measure, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(container);
    for (const child of Array.from(container.children)) observer?.observe(child);
    return () => { container.removeEventListener('scroll', measure); observer?.disconnect(); };
  }, [itemKey]);
  const label = level === 0 ? 'main categories' : `subcategory level ${level}`;
  return <div className="flex min-w-0 items-center gap-2">
    <div className="relative min-w-0 flex-1"><div ref={row} aria-label={level === 0 ? 'Main categories' : `Subcategories level ${level}`} role="group" tabIndex={0} className="scrollbar-hidden flex w-full min-w-0 max-w-full snap-x gap-2 overflow-x-auto overscroll-x-contain focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">
      {items.map((category) => {
        const active = selectedIds.has(category.id);
        return <button key={category.id} type="button" aria-pressed={active} onClick={() => onToggle(category)} className={`group inline-flex shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-full border px-3 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none ${level === 0 ? 'min-h-10 text-sm' : 'min-h-8 text-xs sm:text-[13px]'} ${active ? 'border-sky-600 bg-sky-50 text-sky-800' : 'border-slate-200 bg-white text-slate-700 hover:border-sky-400 hover:text-sky-700'}`}>
          {level === 0 && <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-slate-100 [&>span]:!size-8"><CategoryIcon slug={category.slug} name={category.name} imageUrl={category.imageUrl} /></span>}
          {category.name}{active && <span aria-hidden="true" className="text-base leading-none">×</span>}
        </button>;
      })}
    </div>
      {edges.left && <><div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 z-20 bg-gradient-to-r from-white via-white/90 to-transparent ${level === 0 ? 'w-20' : 'w-14'}`} /><button type="button" aria-label={`Scroll ${label} left`} onClick={() => row.current?.scrollBy({ left: -240, behavior: 'smooth' })} className={`absolute left-0 top-1/2 z-30 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full text-slate-600 focus-visible:outline-2 focus-visible:outline-[#0077b6] md:inline-flex ${level === 0 ? 'bg-white shadow-sm hover:bg-slate-100' : 'bg-transparent hover:bg-white/80'}`}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={level === 0 ? 'size-5' : 'size-4'}><path d="m15 5-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" /></svg></button></>}
      {edges.right && <><div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 z-20 bg-gradient-to-l from-white via-white/90 to-transparent ${level === 0 ? 'w-20' : 'w-14'}`} /><button type="button" aria-label={`Scroll ${label} right`} onClick={() => row.current?.scrollBy({ left: 240, behavior: 'smooth' })} className={`absolute right-0 top-1/2 z-30 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full text-slate-600 focus-visible:outline-2 focus-visible:outline-[#0077b6] md:inline-flex ${level === 0 ? 'bg-white shadow-sm hover:bg-slate-100' : 'bg-transparent hover:bg-white/80'}`}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={level === 0 ? 'size-5' : 'size-4'}><path d="m9 5 7 7-7 7" strokeLinecap="round" strokeLinejoin="round" /></svg></button></>}
    </div>
    {level === 0 && onClear && <button type="button" onClick={onClear} className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-700 hover:border-sky-500 sm:px-3 sm:text-sm">Clear all</button>}
  </div>;
}

export function CategoryChips({ categories, selected, onSelect, onClear }: { categories: CategoryNode[]; selected?: string; onSelect: (slug: string | null) => void; onClear?: () => void }) {
  const active = categories.filter((category) => category.isActive !== false);
  const selectedNodes = (selected?.split(',') ?? []).map((slug) => findCategory(active, slug)).filter((node): node is CategoryNode => !!node);
  const selectedIds = new Set(selectedNodes.flatMap((node) => categoryLineage(active, node).map((part) => part.id)));
  const sort = (items: CategoryNode[]) => items.sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name));
  const levels: CategoryNode[][] = [sort(active.filter((category) => !category.parentId))];
  while (levels.at(-1)?.length) {
    const parents = new Set(levels.at(-1)!.filter((node) => selectedIds.has(node.id)).map((node) => node.id));
    if (!parents.size) break;
    const next = sort(active.filter((node) => !!node.parentId && parents.has(node.parentId)));
    if (!next.length) break;
    levels.push(next);
  }
  function toggle(node: CategoryNode) {
    const paths = selectedNodes.map((item) => ({ item, path: categoryLineage(active, item) }));
    const isSelected = selectedIds.has(node.id);
    const remaining = paths.filter(({ item, path }) => isSelected ? !path.some((part) => part.id === node.id) : !categoryLineage(active, node).some((part) => part.id === item.id));
    const slugs = remaining.map(({ item }) => item.slug);
    if (!isSelected) slugs.push(node.slug);
    else if (node.parentId && !remaining.some(({ path }) => path.some((part) => part.id === node.parentId))) {
      const parent = active.find((item) => item.id === node.parentId);
      if (parent) slugs.push(parent.slug);
    }
    onSelect(slugs.length ? slugs.join(',') : null);
  }
  if (!levels[0].length) return null;
  return <nav aria-label="Browse categories" className="mt-5 min-w-0 max-w-full space-y-3">
    {levels.map((items, level) => <CategoryRow key={level} items={items} level={level} selectedIds={selectedIds} onToggle={toggle} onClear={onClear} />)}
  </nav>;
}
