'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import emptyFilterRobot from '@/assets/svg/empty-filter-robot.svg';
import { useRouter, useSearchParams } from 'next/navigation';
import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { CategoryResponse, DiscoveryProductsResponse } from '@/lib/api-types';
import { ProductGridLayout, ProductGridSkeleton, ProductCardSkeleton } from '@/components/product/product-grid-layout';
import { StorefrontProductCard } from '@/components/product/storefront-product-card';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import { AdminSelect } from '@/components/ui/admin-form';
import { CategoryChips } from './category-chips';
import { FilterPanel } from './filter-panel';
import { discoveryParams, filterCount, parseDiscoveryQuery, type DiscoveryQuery } from './discovery-query';

type Option = { name: string; slug: string };
type Props = { categories: CategoryResponse[]; brands: Option[]; vendors: Option[]; maxPriceCents: number; initialQuery: DiscoveryQuery; initialProducts: DiscoveryProductsResponse; specials?: boolean };

function MobileFilters({ close, query, categories, brands, vendors, maxPriceCents, update, clear, count, total }: { close: () => void; query: DiscoveryQuery; categories: CategoryResponse[]; brands: Option[]; vendors: Option[]; maxPriceCents: number; update: (changes: Partial<DiscoveryQuery>) => void; clear: () => void; count: number; total?: number }) {
  const dialog = usePreviewDialog();
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  function requestClose() {
    if (closing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { close(); return; }
    setClosing(true);
    timer.current = setTimeout(close, 200);
  }
  return <dialog ref={dialog} aria-labelledby="mobile-filter-title" onCancel={(event) => { if (event.target === event.currentTarget) { event.preventDefault(); requestClose(); } }} onClick={(event) => { if (event.target === event.currentTarget) requestClose(); }} className={`fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-2xl border-0 bg-white p-0 shadow-2xl backdrop:bg-slate-950/40 ${closing ? 'motion-safe:animate-[discovery-sheet-out_200ms_ease-in_both]' : 'motion-safe:animate-[range-sheet-in_240ms_ease-out_both]'}`}>
    <div className="flex max-h-[88dvh] flex-col"><div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200" aria-hidden="true" /><header className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 id="mobile-filter-title" className="text-lg font-bold text-slate-900">Filter products</h2><button type="button" onClick={requestClose} autoFocus aria-label="Close filters" className="grid size-10 place-items-center rounded-full text-2xl text-slate-600 hover:bg-slate-100">×</button></header><div className="min-h-0 overflow-y-auto overscroll-contain px-5 py-4"><FilterPanel query={query} categories={categories} brands={brands} vendors={vendors} maxPriceCents={maxPriceCents} update={update} clear={clear} count={count} /></div><div className="border-t border-slate-100 px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3"><button type="button" onClick={requestClose} className="h-11 w-full rounded-lg bg-[var(--shopnest-action)] text-sm font-bold text-white">{total === undefined ? 'Show products' : `Show ${total} product${total === 1 ? '' : 's'}`}</button></div></div>
  </dialog>;
}

function EmptyProducts({ canClear, hasSearch, clear }: { canClear: boolean; hasSearch: boolean; clear: () => void }) {
  return <div className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center sm:min-h-[380px]">
    <Image src={emptyFilterRobot} alt="" unoptimized className="h-auto w-48 sm:w-56" />
    <h2 className="mt-5 text-xl font-bold text-slate-800 sm:text-2xl">We couldn’t find a match</h2>
    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 sm:text-base">Try adjusting your search or filters to discover more products.</p>
    {canClear && <button type="button" onClick={clear} className="mt-6 min-h-11 rounded-lg bg-[var(--shopnest-action)] px-6 text-sm font-bold text-white transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">{hasSearch ? 'Clear search and filters' : 'Clear filters'}</button>}
  </div>;
}

export function ProductDiscovery({ categories, brands, vendors, maxPriceCents, initialQuery, initialProducts, specials = false }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = useMemo(() => ({ ...parseDiscoveryQuery(new URLSearchParams(searchParams.toString())), ...(specials ? { discounted: 'true' } : {}) }), [searchParams, specials]);
  const params = useMemo(() => discoveryParams(query), [query]);
  const initialKey = JSON.stringify(discoveryParams(initialQuery));
  const currentKey = JSON.stringify(params);
  const [sidebar, setSidebar] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const desktopFilters = useRef<HTMLElement>(null);
  useEffect(() => {
    const filters = desktopFilters.current;
    if (!filters) return;

    let previousScrollY = window.scrollY;
    let stickyTop = 0;
    let frame = 0;
    const updatePosition = (reset = false) => {
      if (window.innerWidth < 1024) return;
      const topLimit = window.innerWidth >= 1280 ? 120 : 164;
      const bottomLimit = Math.min(topLimit, window.innerHeight - filters.offsetHeight - 16);
      if (reset) stickyTop = topLimit;
      else stickyTop = Math.max(bottomLimit, Math.min(topLimit, stickyTop - (window.scrollY - previousScrollY)));
      filters.style.top = `${stickyTop}px`;
      previousScrollY = window.scrollY;
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => updatePosition());
    };
    const onResize = () => updatePosition(true);
    updatePosition(true);
    const observer = new ResizeObserver(() => updatePosition());
    observer.observe(filters);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  const result = useInfiniteQuery({
    queryKey: ['discover-products', params],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api.discoverProducts(pageParam ? { ...params, cursor: pageParam } : params),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    initialData: currentKey === initialKey ? { pages: [initialProducts], pageParams: [null] } : undefined,
    staleTime: 20_000,
    refetchInterval: 20_000,
    retry: false,
  });
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = result;
  useEffect(() => {
    const target = sentinel.current;
    if (!target || !hasNextPage || isFetchingNextPage || isFetchNextPageError || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage(); }, { rootMargin: '400px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);
  const products = result.data?.pages.flatMap((page) => page.items) ?? [];
  const total = result.data?.pages[0]?.total;
  const count = filterCount(query);
  function update(changes: Partial<DiscoveryQuery>) {
    const url = new URL(window.location.href);
    const next: DiscoveryQuery = { ...parseDiscoveryQuery(url.searchParams), ...changes };
    const leaveSpecials = specials && Object.keys(changes).length === 1 && changes.discounted === undefined && 'discounted' in changes;
    if (leaveSpecials) { url.pathname = '/shop'; delete next.discounted; }
    for (const key of ['q', 'category', 'brand', 'vendor', 'minPrice', 'maxPrice', 'discounted', 'inStock', 'minRating', 'ratings', 'collection', 'sort', 'sortBy', 'sortOrder', 'page', 'cursor']) url.searchParams.delete(key);
    Object.entries(next).forEach(([key, value]) => { if (value) url.searchParams.set(key, value); });
    if (leaveSpecials) router.push(`${url.pathname}${url.search}${url.hash}`);
    else window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }
  function clearFilters() { update({ category: undefined, brand: undefined, vendor: undefined, minPrice: undefined, maxPrice: undefined, discounted: undefined, inStock: undefined, minRating: undefined, ratings: undefined }); }
  function clearCategories() { update({ category: undefined }); }
  const panel = { query, categories, brands, vendors, maxPriceCents, update, clear: clearFilters, count };
  const activeCollection = query.collection === 'best' ? 'Best selling products' : query.collection === 'specials' ? 'Today’s deals' : query.collection === 'limited' ? 'Limited-time deals' : null;
  return <div className="mx-auto max-w-[1376px] font-lato">
    <div className={`flex items-start transition-[gap] duration-200 motion-reduce:transition-none ${sidebar ? 'lg:gap-6 xl:gap-8' : 'gap-0'}`}>
      <aside ref={desktopFilters} id="desktop-filter-area" aria-label="Product filters" inert={!sidebar} className={`hidden shrink-0 self-start overflow-clip bg-white transition-[width,opacity] duration-200 ease-out motion-reduce:transition-none lg:sticky lg:top-[164px] lg:block xl:top-[120px] ${sidebar ? 'w-[240px] opacity-100 xl:w-[260px]' : 'w-0 opacity-0'}`}><div className="w-[240px] pr-2 xl:w-[260px]"><FilterPanel {...panel} /></div></aside>
      <section aria-labelledby="browse-products-title" className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3"><div><h1 id="browse-products-title" className="text-2xl font-bold text-slate-900 sm:text-[28px]">{specials ? 'Specials' : 'Browse products'}</h1><p aria-live="polite" className="mt-1 text-sm text-slate-500">{total === undefined ? <><span aria-hidden="true" className="inline-block h-4 w-20 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" /><span className="sr-only">Loading product count</span></> : `${total.toLocaleString('en-US')} product${total === 1 ? '' : 's'}`}{query.q ? ` for “${query.q}”` : ''}</p></div><div className="flex items-center gap-2"><button type="button" aria-expanded={sidebar} aria-controls="desktop-filter-area" onClick={() => setSidebar(!sidebar)} className={`hidden min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] lg:inline-flex ${sidebar ? 'border-sky-600 bg-sky-50 text-sky-800' : 'border-slate-200 bg-white text-slate-700 hover:border-sky-500'}`}><FilterIcon /> Filters {count > 0 && <span className="rounded-full bg-sky-50 px-1.5 text-xs text-sky-700">{count}</span>}</button><button type="button" aria-haspopup="dialog" onClick={() => setMobileOpen(true)} className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm font-semibold lg:hidden ${mobileOpen || count > 0 ? 'border-sky-600 bg-sky-50 text-sky-800' : 'border-slate-200 bg-white text-slate-700'}`}><FilterIcon /> Filters {count > 0 && <span className="rounded-full bg-sky-50 px-1.5 text-xs text-sky-700">{count}</span>}</button><div className="relative z-40 w-[160px] sm:w-[190px]"><label htmlFor="discovery-sort" className="sr-only">Sort products</label><AdminSelect id="discovery-sort" value={query.sort ?? (query.collection === 'best' ? 'best' : 'newest')} onChange={(sort) => update({ sort })} options={[{ value: 'newest', label: 'Newest' }, ...(query.collection === 'best' ? [{ value: 'best', label: 'Best selling' }] : []), { value: 'price-asc', label: 'Price: low to high' }, { value: 'price-desc', label: 'Price: high to low' }, { value: 'name-asc', label: 'Name: A to Z' }]} /></div></div></div>
        {(query.q || activeCollection) && <div className="mt-4 flex flex-wrap items-center gap-2">
          {query.q && <button type="button" onClick={() => update({ q: undefined })} className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-semibold text-sky-800 transition-colors hover:bg-sky-100" aria-label={`Clear search for ${query.q}`}>Search: “{query.q}” <span aria-hidden="true" className="text-lg leading-none">×</span></button>}
          {activeCollection && <button type="button" onClick={() => update({ collection: undefined, sort: undefined })} className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-sm font-semibold text-sky-800" aria-label={`Remove ${activeCollection} filter`}>{activeCollection} <span aria-hidden="true">×</span></button>}
        </div>}
        <CategoryChips categories={categories} selected={query.category} onSelect={(category) => update({ category: category ?? undefined })} onClear={query.category ? clearCategories : undefined} />
        <div className="mt-6 border-t border-slate-100 pt-6" aria-busy={result.isFetching}>
          {result.isPending ? <ProductGridSkeleton count={8} /> : result.isError && !result.data ? <div role="alert" className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-700"><p>Products could not be loaded. Please try again.</p><button type="button" onClick={() => void result.refetch()} className="mt-3 font-bold text-[var(--shopnest-action)]">Try again</button></div> : products.length ? <><ProductGridLayout>{products.map((product) => <StorefrontProductCard key={product.id} product={product} />)}{isFetchingNextPage && Array.from({ length: 4 }, (_, index) => <ProductCardSkeleton key={`loading-${index}`} />)}</ProductGridLayout><div ref={sentinel} className="mt-6 flex min-h-12 justify-center" aria-live="polite">{isFetchingNextPage ? <span className="sr-only" role="status">Loading more products</span> : isFetchNextPageError ? <button type="button" onClick={() => void fetchNextPage()} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-[var(--shopnest-action)]">Couldn’t load more. Try again</button> : null}</div></> : <EmptyProducts canClear={Boolean(query.q || query.category || query.collection || count)} hasSearch={Boolean(query.q)} clear={() => update({ q: undefined, category: undefined, brand: undefined, vendor: undefined, minPrice: undefined, maxPrice: undefined, discounted: undefined, inStock: undefined, minRating: undefined, ratings: undefined, collection: undefined, sort: query.sort === 'best' ? undefined : query.sort })} />}
        </div>
      </section>
    </div>
    {mobileOpen && <MobileFilters {...panel} close={() => setMobileOpen(false)} total={total} />}
  </div>;
}
function FilterIcon() { return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-[18px]"><path d="M4 6h16M7 12h10M10 18h4" /><circle cx="8" cy="6" r="1.5" fill="white" /><circle cx="15" cy="12" r="1.5" fill="white" /></svg>; }
