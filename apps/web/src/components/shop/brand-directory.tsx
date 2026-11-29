'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRightIcon, SearchIcon } from '@/assets/icons';
import { EmptyResults } from '@/components/shop/empty-results';
import { AdminSelect } from '@/components/ui/admin-form';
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
  return <section aria-label="Shop by brand" className="space-y-6">
    <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between xl:gap-6">
      <div className="min-w-0"><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Brands</h1><p className="mt-2 text-[13px] leading-5 text-slate-600 xl:whitespace-nowrap">Find a familiar name or discover something new. Explore products available from each brand.</p></div>
      <div className="flex w-full flex-col gap-3 sm:flex-row xl:w-auto xl:shrink-0">
        <div className="flex h-10 w-full items-center gap-2.5 rounded-md border border-[#cbd2e0] bg-white px-3 transition-[border-color,box-shadow] hover:border-[#91b4c7] focus-within:border-[#0077b6] focus-within:ring-2 focus-within:ring-[#0077b6]/10 sm:max-w-80 xl:w-[280px]"><SearchIcon className="size-4 shrink-0 text-slate-500" /><label htmlFor="brand-search" className="sr-only">Search brands</label><input id="brand-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search brands" className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500" /></div>
        <div className="w-full sm:w-52 xl:w-48"><label htmlFor="brand-sort" className="sr-only">Sort brands</label><AdminSelect id="brand-sort" value={sort} onChange={(value) => setSort(value as BrandSort)} options={[{ value: 'name-asc', label: 'Alphabetical: A–Z' }, { value: 'name-desc', label: 'Alphabetical: Z–A' }, { value: 'products-desc', label: 'Most products' }]} /></div>
      </div>
    </header>
    {filtered.length ? <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map((brand) => <li key={brand.id}><Link href={`/shop?brand=${encodeURIComponent(brand.slug)}&inStock=true`} className="group flex min-h-[116px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-[0_10px_24px_rgba(15,23,42,0.07)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transform-none motion-reduce:transition-none"><BrandMark brand={brand} /><span className="min-w-0 flex-1"><span className="block line-clamp-2 text-[15px] font-bold leading-5 text-slate-900 transition-colors group-hover:text-[var(--shopnest-action)]">{brand.name}</span><span className="mt-2 block text-xs font-medium text-slate-500 tabular-nums">{brand.productCount.toLocaleString('en-US')} {brand.productCount === 1 ? 'product' : 'products'}</span></span><ArrowRightIcon className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[var(--shopnest-action)] motion-reduce:transition-none" /></Link></li>)}
    </ul> : <EmptyResults description={search.trim() ? 'Try another brand name or clear your search to see all available brands.' : 'There are no available brands to browse right now.'} actionLabel={search.trim() ? 'Show all brands' : undefined} onAction={() => setSearch('')} />}
  </section>;
}
