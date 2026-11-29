'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRightIcon, SearchIcon } from '@/assets/icons';
import type { StorefrontBrandResponse } from '@/lib/api-types';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const brandLetter = (name: string) => /^[A-Z]$/.test(name[0]?.toLocaleUpperCase('en-US') ?? '') ? name[0].toLocaleUpperCase('en-US') : '#';

function BrandMark({ brand }: { brand: StorefrontBrandResponse }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = brand.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]?.toLocaleUpperCase()).join('');
  return <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 text-xl font-bold tracking-tight text-[var(--shopnest-action)] transition-colors group-hover:bg-sky-50 sm:size-[72px]">
    {brand.logoUrl && !imageFailed ? <Image src={brand.logoUrl} alt={`${brand.name} logo`} fill sizes="72px" className="object-contain p-2" unoptimized={!isFirstPartyImageUrl(brand.logoUrl)} onError={() => setImageFailed(true)} /> : <span aria-hidden="true">{initials || '?'}</span>}
  </span>;
}

export function BrandDirectory({ brands, initialSearch = '' }: { brands: StorefrontBrandResponse[]; initialSearch?: string }) {
  const [search, setSearch] = useState(initialSearch);
  const [letter, setLetter] = useState('All');
  const availableLetters = useMemo(() => new Set(brands.map((brand) => brandLetter(brand.name))), [brands]);
  const filtered = useMemo(() => brands.filter((brand) => {
    const matchesSearch = brand.name.toLocaleLowerCase('en-US').includes(search.trim().toLocaleLowerCase('en-US'));
    return matchesSearch && (letter === 'All' || brandLetter(brand.name) === letter);
  }), [brands, search, letter]);
  return <section aria-label="Shop by brand" className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--shopnest-action)]">Shop by brand</p><p className="mt-1 text-sm text-slate-600"><span className="font-bold tabular-nums text-slate-900">{filtered.length}</span> {filtered.length === 1 ? 'brand' : 'brands'} ready to explore</p></div>
      <div className="relative w-full sm:max-w-sm"><SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-500" /><label htmlFor="brand-search" className="sr-only">Search brands</label><input id="brand-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search brands" className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-sm text-slate-900 outline-none transition-[border-color,box-shadow] focus:border-[var(--shopnest-action)] focus:ring-2 focus:ring-sky-100" /></div>
    </div>
    <nav aria-label="Brand alphabet" className="scrollbar-hidden flex max-w-full gap-1 overflow-x-auto border-b border-slate-200 pb-3">
      {['All', '#', ...LETTERS].map((item) => <button key={item} type="button" aria-current={letter === item ? 'true' : undefined} disabled={item !== 'All' && !availableLetters.has(item)} onClick={() => setLetter(item)} className={`min-h-9 min-w-9 shrink-0 rounded-lg px-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] ${letter === item ? 'bg-[var(--shopnest-action)] text-white' : 'text-slate-600 hover:bg-sky-50 hover:text-[var(--shopnest-action)] disabled:cursor-default disabled:text-slate-300 disabled:hover:bg-transparent'}`}>{item}</button>)}
    </nav>
    {filtered.length ? <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map((brand) => <li key={brand.id}><Link href={`/shop?brand=${encodeURIComponent(brand.slug)}&inStock=true`} className="group flex min-h-[116px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transform-none motion-reduce:transition-none"><BrandMark brand={brand} /><span className="min-w-0 flex-1"><span className="block line-clamp-2 text-[15px] font-bold leading-5 text-slate-900 transition-colors group-hover:text-[var(--shopnest-action)]">{brand.name}</span><span className="mt-2 block text-xs font-medium text-slate-500 tabular-nums">{brand.productCount.toLocaleString('en-US')} {brand.productCount === 1 ? 'product' : 'products'}</span></span><ArrowRightIcon className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[var(--shopnest-action)] motion-reduce:transition-none" /></Link></li>)}
    </ul> : <div role="status" className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-12 text-center"><p className="text-lg font-bold text-slate-900">No brands found</p><p className="mt-2 text-sm text-slate-600">Try another name or letter.</p><button type="button" onClick={() => { setSearch(''); setLetter('All'); }} className="mt-5 min-h-10 rounded-lg px-4 text-sm font-bold text-[var(--shopnest-action)] hover:bg-sky-100">Show all brands</button></div>}
  </section>;
}
