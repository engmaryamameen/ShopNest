'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { AdminSwitch } from '@/components/ui/admin-form';
import type { DiscoveryQuery } from './discovery-query';
import type { CategoryResponse } from '@/lib/api-types';
import { selectedCategoryAndAncestorSlugs, toggleCategorySelection } from '@/lib/category-tree';

type Option = { name: string; slug: string; depth?: number };
type Props = { query: DiscoveryQuery; categories?: CategoryResponse[]; brands: Option[]; vendors: Option[]; maxPriceCents: number; update: (changes: Partial<DiscoveryQuery>) => void; clear: () => void; count: number };

function FilterSection({ title, children, noDivider = false, selectedCount = 0 }: { title: string; children: ReactNode; noDivider?: boolean; selectedCount?: number }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return <section className={`${noDivider ? '' : 'border-t border-slate-200'} py-4`}>
    <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-3 py-1 text-left text-sm font-bold text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">
      <span>{title}</span><span className="ml-auto flex items-center gap-2">{selectedCount > 0 && <span aria-hidden="true" className="grid min-w-5 place-items-center rounded-full bg-sky-100 px-1.5 py-0.5 text-xs font-bold text-sky-800">{selectedCount}</span>}<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}><path d="m5 7 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
    </button>
    <div id={id} inert={!open} className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}><div className="min-h-0 overflow-hidden"><div className="pt-4">{children}</div></div></div>
  </section>;
}

function Options({ label, options, values, selectedCount, onChange }: { label: string; options: Option[]; values: string[]; selectedCount?: number; onChange: (values: string[], changedSlug: string) => void }) {
  const [search, setSearch] = useState('');
  const matches = options.filter((option) => option.name.toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()));
  return <FilterSection title={label} noDivider={label === 'Categories'} selectedCount={selectedCount ?? values.length}>
    {options.length > 6 && <input aria-label={`Search ${label.toLowerCase()}`} placeholder={`Search ${label.toLowerCase()}`} className="h-10 w-full rounded-lg border-0 bg-slate-100 px-3 text-sm text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]" value={search} onChange={(event) => setSearch(event.target.value)} />}
    <div tabIndex={matches.length > 6 ? 0 : undefined} aria-label={`${label} options`} className={`${options.length > 6 ? 'mt-4' : ''} max-h-52 space-y-3 overflow-y-auto pr-2 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-[5px] [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-400 [&::-webkit-scrollbar-track]:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]`}>
      {matches.map((option) => <label key={option.slug} className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-700" style={{ paddingLeft: `${Math.min(option.depth ?? 0, 4) * 10}px` }}><Checkbox checked={values.includes(option.slug)} onChange={(event) => onChange(event.target.checked ? [...values, option.slug] : values.filter((value) => value !== option.slug), option.slug)} /><span>{option.name}</span></label>)}
      {!matches.length && <p className="text-sm text-slate-500">No matches found.</p>}
    </div>
  </FilterSection>;
}

function PriceRange({ query, maxPriceCents, update }: Pick<Props, 'query' | 'maxPriceCents' | 'update'>) {
  const available = Number.isFinite(maxPriceCents) && maxPriceCents > 0;
  const ceiling = Math.max(100, available ? maxPriceCents : 0, Number(query.maxPrice || 0), Number(query.minPrice || 0));
  const [range, setRange] = useState<[number, number]>([Number(query.minPrice || 0), query.maxPrice === undefined ? ceiling : Number(query.maxPrice)]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<[number, number] | null>(null);
  useEffect(() => { setRange([Number(query.minPrice || 0), query.maxPrice === undefined ? ceiling : Number(query.maxPrice)]); }, [query.minPrice, query.maxPrice, ceiling]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const step = 1;
  const format = (value: number) => (value / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  function flush() {
    if (timer.current) clearTimeout(timer.current);
    const next = pending.current;
    if (!next) return;
    pending.current = null;
    update({ minPrice: next[0] > 0 ? String(next[0]) : undefined, maxPrice: next[1] < ceiling ? String(next[1]) : undefined });
  }
  function change(index: 0 | 1, value: number) {
    const next: [number, number] = index === 0 ? [Math.min(value, range[1]), range[1]] : [range[0], Math.max(value, range[0])];
    setRange(next);
    if (timer.current) clearTimeout(timer.current);
    pending.current = next;
    timer.current = setTimeout(flush, 300);
  }
  if (!available) return <FilterSection title="Price"><p className="text-sm text-slate-500">Price range is currently unavailable.</p></FilterSection>;
  return <FilterSection title="Price"><div className="flex items-center justify-between gap-3 text-sm text-slate-600"><span className="font-semibold">Price range</span><span className="text-right tabular-nums">{format(range[0])}–{format(range[1])}</span></div>
    <div className="relative mt-4 h-8" style={{ '--range-start': `${range[0] / ceiling * 100}%`, '--range-end': `${range[1] / ceiling * 100}%` } as React.CSSProperties}>
      <div aria-hidden="true" className="absolute inset-x-0 top-3.5 h-1.5 rounded-full bg-slate-200" /><div aria-hidden="true" className="absolute top-3.5 h-1.5 rounded-full bg-[#0077b6]" style={{ left: 'var(--range-start)', right: 'calc(100% - var(--range-end))' }} />
      {[0, 1].map((index) => <input key={index} type="range" aria-label={index === 0 ? 'Minimum price' : 'Maximum price'} aria-valuetext={format(range[index])} min={0} max={ceiling} step={step} value={range[index]} onChange={(event) => change(index as 0 | 1, Number(event.target.value))} onPointerUp={flush} onBlur={flush} className={`discovery-range absolute inset-x-0 top-0 h-8 w-full ${index === 0 && range[0] >= ceiling - step ? 'z-20' : index === 1 ? 'z-10' : ''}`} />)}
    </div>
  </FilterSection>;
}

export function FilterPanel({ query, categories = [], brands, vendors, maxPriceCents, update, clear, count }: Props) {
  const selectedCategories = query.category?.split(',').filter(Boolean) ?? [];
  const selectedBrands = query.brand?.split(',').filter(Boolean) ?? [];
  const selectedVendors = query.vendor?.split(',').filter(Boolean) ?? [];
  const selectedRatings = query.ratings?.split(',').filter(Boolean) ?? [];
  const activeCategories = categories.filter(category => category.isActive !== false);
  const categoryIds = new Set(activeCategories.map(category => category.id));
  const children = new Map<string | null, CategoryResponse[]>();
  for (const category of activeCategories) {
    const parent = category.parentId && categoryIds.has(category.parentId) ? category.parentId : null;
    children.set(parent, [...(children.get(parent) ?? []), category]);
  }
  for (const siblings of children.values()) siblings.sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name));
  const categoryOptions: Option[] = [];
  const visited = new Set<string>();
  function appendCategory(category: CategoryResponse, depth: number) {
    if (visited.has(category.id)) return;
    visited.add(category.id);
    categoryOptions.push({ name: category.name, slug: category.slug, depth });
    for (const child of children.get(category.id) ?? []) appendCategory(child, depth + 1);
  }
  for (const root of children.get(null) ?? []) appendCategory(root, 0);
  for (const category of activeCategories) appendCategory(category, 0);
  return <div className="text-slate-800">
    <div className="pb-5"><div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-bold text-slate-900">Filters</h2>{count > 0 && <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">{count} selected</span>}</div><button type="button" onClick={clear} className="mt-4 min-h-10 w-full rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">Clear all</button></div>
    {!!categoryOptions.length && <Options label="Categories" options={categoryOptions} values={selectedCategoryAndAncestorSlugs(activeCategories, selectedCategories)} selectedCount={selectedCategories.length} onChange={(_values, slug) => { const values = toggleCategorySelection(activeCategories, selectedCategories, slug); update({ category: values.length ? values.join(',') : undefined }); }} />}
    <Options label="Brands" options={brands} values={selectedBrands} onChange={(values) => update({ brand: values.length ? values.join(',') : undefined })} />
    <Options label="Sellers" options={vendors} values={selectedVendors} onChange={(values) => update({ vendor: values.length ? values.sort().join(',') : undefined })} />
    <PriceRange query={query} maxPriceCents={maxPriceCents} update={update} />
    <FilterSection title="Customer rating" selectedCount={selectedRatings.length}><div className="space-y-3">{[5, 4, 3, 2, 1].map((rating) => <label key={rating} className="flex cursor-pointer items-center gap-2.5 text-sm"><Checkbox checked={selectedRatings.includes(String(rating))} onChange={(event) => { const values = event.target.checked ? [...selectedRatings, String(rating)] : selectedRatings.filter(value => value !== String(rating)); update({ ratings: values.length ? values.join(',') : undefined, minRating: undefined }); }} />{rating === 5 ? '5 stars' : `${rating}.0–${rating}.9 stars`}</label>)}</div></FilterSection>
    <div className="space-y-6 border-t border-slate-200 py-5"><div className="flex items-center gap-3"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5 shrink-0 text-slate-500"><path d="M12 2 14.4 3.6 17.3 3.4 18.6 6 21.2 7.3 21 10.2 22.6 12.6 21 15 21.2 17.9 18.6 19.2 17.3 21.8 14.4 21.6 12 23.2 9.6 21.6 6.7 21.8 5.4 19.2 2.8 17.9 3 15 1.4 12.6 3 10.2 2.8 7.3 5.4 6 6.7 3.4 9.6 3.6 12 2Z" fill="currentColor"/><path d="m9 15.5 6-6" stroke="#fff" strokeWidth="2" strokeLinecap="round"/><circle cx="9.25" cy="9.75" r="1.25" fill="#fff"/><circle cx="14.75" cy="15.25" r="1.25" fill="#fff"/></svg><div className="min-w-0 flex-1"><AdminSwitch variant="setting" label="Only discounted products" checked={query.discounted === 'true'} onChange={(checked) => update({ discounted: checked ? 'true' : undefined, ...(checked ? { inStock: undefined } : {}) })} /></div></div><div className="flex items-center gap-3"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5 shrink-0 text-slate-500"><rect x="3" y="3" width="18" height="18" rx="4.5" fill="currentColor"/><path d="m6.8 9.2 1.3 1.3L10.4 8m2.1 1.3h4.7M6.8 14.8l1.3 1.3 2.3-2.5m2.1 1.3h4.7" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg><div className="min-w-0 flex-1"><AdminSwitch variant="setting" label="Only products in stock" checked={query.inStock !== 'false'} onChange={(checked) => update({ inStock: checked ? undefined : 'false' })} /></div></div></div>
  </div>;
}
