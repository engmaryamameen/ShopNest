'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRightIcon, SearchIcon } from '@/assets/icons';
import type { StorefrontBrandResponse } from '@/lib/api-types';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';

type BrandSort = 'name-asc' | 'name-desc' | 'products-desc';

function BrandMark({ brand }: { brand: StorefrontBrandResponse }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = brand.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toLocaleUpperCase()).join('');
  return <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 text-xl font-bold tracking-tight text-[var(--shopnest-action)] transition-colors group-hover:bg-sky-50 sm:size-[72px]">
    {brand.logoUrl && !imageFailed ? <Image src={brand.logoUrl} alt={`${brand.name} logo`} fill sizes="72px" className="object-contain p-2" unoptimized={!isFirstPartyImageUrl(brand.logoUrl)} onError={() => setImageFailed(true)} /> : <span aria-hidden="true">{initials || '?'}</span>}
  </span>;
}

export function BrandDirectory({ brands, initialSearch = '' }: { brands: StorefrontBrandResponse[]; initialSearch?: string }) {
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState<BrandSort>('name-asc');
  const filtered = useMemo(() => brands
    .filter((brand) => brand.name.toLocaleLowerCase('en-US').includes(search.trim().toLocaleLowerCase('en-US')))
    .sort((a, b) => sort === 'products-desc'
      ? b.productCount - a.productCount || a.name.localeCompare(b.name, 'en-US', { numeric: true })
      : sort === 'name-desc'
        ? b.name.localeCompare(a.name, 'en-US', { numeric: true })
        : a.name.localeCompare(b.name, 'en-US', { numeric: true })), [brands, search, sort]);
  return <section aria-label="Shop by brand" className="-mt-3 space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
      <div className="flex h-12 w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition-[border-color,box-shadow] focus-within:border-[var(--shopnest-action)] focus-within:ring-2 focus-within:ring-[var(--shopnest-action)]/15 sm:max-w-sm"><SearchIcon className="size-5 shrink-0 text-slate-500" /><label htmlFor="brand-search" className="sr-only">Search brands</label><input id="brand-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search brands" className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500" /></div>
      <div className="relative w-full sm:w-56"><label htmlFor="brand-sort" className="sr-only">Sort brands</label><select id="brand-sort" value={sort} onChange={(event) => setSort(event.target.value as BrandSort)} className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-10 text-sm font-medium text-slate-700 outline-none transition-[border-color,box-shadow] focus-visible:border-[var(--shopnest-action)] focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)]/15"><option value="name-asc">Alphabetical: A–Z</option><option value="name-desc">Alphabetical: Z–A</option><option value="products-desc">Most products</option></select><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-slate-500"><path d="m5 7 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" /></svg></div>
    </div>
    {filtered.length ? <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map((brand) => <li key={brand.id}><Link href={`/shop?brand=${encodeURIComponent(brand.slug)}&inStock=true`} className="group flex min-h-[116px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transform-none motion-reduce:transition-none"><BrandMark brand={brand} /><span className="min-w-0 flex-1"><span className="block line-clamp-2 text-[15px] font-bold leading-5 text-slate-900 transition-colors group-hover:text-[var(--shopnest-action)]">{brand.name}</span><span className="mt-2 block text-xs font-medium text-slate-500 tabular-nums">{brand.productCount.toLocaleString('en-US')} {brand.productCount === 1 ? 'product' : 'products'}</span></span><ArrowRightIcon className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[var(--shopnest-action)] motion-reduce:transition-none" /></Link></li>)}
    </ul> : <div role="status" className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 text-center"><p className="text-lg font-bold text-slate-900">No brands found</p><p className="mt-2 text-sm text-slate-600">Try another name or clear your search.</p><button type="button" onClick={() => setSearch('')} className="mt-5 min-h-10 rounded-lg px-4 text-sm font-bold text-[var(--shopnest-action)] hover:bg-sky-100">Show all brands</button></div>}
  </section>;
}
