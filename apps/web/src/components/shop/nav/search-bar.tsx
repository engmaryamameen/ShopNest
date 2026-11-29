'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { ProductCardResponse } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';

import { ChevronDownIcon, SearchIcon } from '@/assets/icons';

import { CategoryPickerPanel } from './category-picker-panel';
import { FOCUS_RING_INSET } from './styles';
import type { HeaderCategory } from './types';
import { usePopover } from './use-popover';
import { usePresence } from './use-presence';

type SearchBarProps = {
  categories: HeaderCategory[];
  className?: string;
};

export function SearchBar({ categories, className = '' }: SearchBarProps) {
  const [scopeSlug, setScopeSlug] = useState<string | null>(null);
  const [term, setTerm] = useState('');
  const [resultsOpen, setResultsOpen] = useState(false);
  const [results, setResults] = useState<ProductCardResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const scope = usePopover<HTMLFormElement, HTMLButtonElement>();
  const scopePresence = usePresence(scope.open, 160);
  const resultsPresence = usePresence(resultsOpen && !scope.open && term.trim().length >= 2, 180);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const scopeLabel = scopeSlug
    ? (categories.find((category) => category.slug === scopeSlug)?.name ?? 'All')
    : 'All';

  useEffect(() => {
    const query = term.trim();
    if (query.length < 2) { setResults([]); setLoading(false); setFailed(false); return; }
    let active = true;
    setResults([]);
    setLoading(true);
    setFailed(false);
    const timer = window.setTimeout(() => {
      void api.discoverProducts({ q: query, ...(scopeSlug ? { category: scopeSlug } : {}), limit: 6, inStock: 'false' })
        .then((response) => { if (active) { setResults(response.items); setFailed(false); } })
        .catch(() => { if (active) { setResults([]); setFailed(true); } })
        .finally(() => { if (active) setLoading(false); });
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [term, scopeSlug]);

  useEffect(() => {
    if (!resultsOpen) return;
    const onOutside = (event: PointerEvent) => {
      if (!scope.rootRef.current?.contains(event.target as Node)) setResultsOpen(false);
    };
    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, [resultsOpen, scope.rootRef]);

  return (
    <form
      ref={scope.rootRef}
      action="/shop"
      method="GET"
      role="search"
      className={`group/search relative min-w-0 w-full ${className}`}
      onKeyDown={(event) => { if (event.key === 'Escape' && resultsOpen) { event.stopPropagation(); setResultsOpen(false); } }}
    >
      <div
        className="
          flex h-11 w-full items-center
          rounded-xl border border-[#cbd2e0] bg-white shadow-[0_1px_2px_rgb(15_23_42/3%)]
          transition-[border-color,box-shadow,transform] duration-200
          group-focus-within/search:border-[#f2f2f2]
          group-focus-within/search:shadow-[0_5px_12px_rgb(94_94_94/10%),0_14px_20px_rgb(94_94_94/8%)]
          motion-safe:group-focus-within/search:-translate-y-px
          motion-reduce:transition-none
        "
      >
        {/* Category scope */}
        <button
          ref={scope.triggerRef}
          type="button"
          onClick={scope.toggle}
          aria-haspopup="listbox"
          aria-expanded={scope.open}
          className={`
            relative order-last flex h-full max-w-[90px] shrink-0
            items-center gap-1 rounded-r-xl
            after:absolute after:inset-y-3 after:left-0 after:w-px after:bg-slate-200
            px-2 sm:max-w-[145px] sm:gap-1.5 sm:px-3.5
            lg:order-first lg:rounded-l-xl lg:rounded-r-none lg:after:left-auto lg:after:right-0
            text-[12px] font-normal leading-[18px]
            text-black
            transition-colors duration-200
            hover:text-[var(--shopnest-action)]
            cursor-pointer
            ${FOCUS_RING_INSET}
          `}
        >
          <span className="truncate">{scopeLabel}</span>

          <ChevronDownIcon
            className={`
              h-3 w-3 shrink-0 text-black/60
              transition-transform duration-200
              ${scope.open ? 'rotate-180' : ''}
            `}
          />
        </button>

        {/* Search input */}
        <div className="relative isolate flex h-full min-w-0 flex-1 items-center gap-2 rounded-l-[11px] pl-2 pr-2 before:pointer-events-none before:absolute before:inset-1 before:rounded-lg before:bg-transparent before:transition-colors before:duration-200 group-focus-within/search:before:bg-[#f8f8f8] motion-reduce:before:transition-none sm:pl-3 lg:rounded-l-none lg:rounded-r-[11px]">
          <button
            type="submit"
            aria-label="Search"
            className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-md text-slate-500 transition-colors group-focus-within/search:text-[var(--shopnest-action)] hover:text-[var(--shopnest-action)] ${FOCUS_RING_INSET}`}
          >
            <SearchIcon className="size-5" />
          </button>
          <label htmlFor={inputId} className="sr-only">
            What are you looking for?
          </label>

          <input
            ref={inputRef}
            id={inputId}
            name="q"
            type="search"
            autoComplete="off"
            placeholder="Search products"
            value={term}
            onChange={(event) => { setTerm(event.target.value); setResultsOpen(true); }}
            onFocus={() => setResultsOpen(true)}
            className="
              relative z-10 h-10 min-w-0 flex-1
              bg-transparent
              text-base font-normal leading-5 sm:text-sm
              text-slate-900
              outline-none
              placeholder:text-black/50
              [&::-webkit-search-cancel-button]:hidden
              [&::-webkit-search-decoration]:hidden
            "
          />

          <input type="hidden" name="category" value={scopeSlug ?? ''} />
        </div>
      </div>

      {/* Category dropdown */}
      {scopePresence.mounted && (
        <div
          inert={!scope.open}
          aria-hidden={!scope.open}
          className={`
            absolute right-0 top-[calc(100%+8px)]
            z-50 w-[min(320px,100%)]
            origin-top-right lg:left-0 lg:right-auto lg:origin-top-left
            transition-[opacity,transform]
            duration-150
            ease-smooth

            ${
              scopePresence.entered
                ? 'translate-y-0 scale-100 opacity-100'
                : 'pointer-events-none -translate-y-1 scale-[0.98] opacity-0'
            }
          `}
        >
          <CategoryPickerPanel
            categories={categories}
            allLabel="All categories"
            selectedSlug={scopeSlug}
            onSelect={(slug) => {
              setScopeSlug(slug);
              scope.close();
              inputRef.current?.focus({ preventScroll: true });
            }}
            onRequestClose={scope.close}
            className="w-full cursor-pointer"
          />
        </div>
      )}
      {resultsPresence.mounted && <div inert={!resultsOpen || scope.open} aria-hidden={!resultsOpen || scope.open} className={`absolute left-0 right-0 top-[calc(100%+8px)] z-40 max-h-[min(70dvh,470px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-[0_16px_36px_rgb(15_23_42/16%)] transition-[opacity,transform] duration-180 ease-out motion-reduce:transition-none ${resultsPresence.entered ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-1 opacity-0'}`}>
        <div className="flex items-center justify-between px-2 py-2"><p className="text-sm font-bold text-slate-900">Search results</p>{loading && <span className="text-xs text-slate-500">Searching…</span>}</div>
        {failed ? <p role="status" className="px-2 py-4 text-sm text-slate-600">Search is unavailable. Try again.</p> : !loading && !results.length ? <p role="status" className="px-2 py-4 text-sm text-slate-600">No products found.</p> : <ul className="space-y-0.5">{results.map((product) => <li key={product.id}><Link href={`/products/${encodeURIComponent(product.slug)}`} onClick={() => { setResultsOpen(false); setTerm(''); }} className="flex min-w-0 items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-sky-50 focus-visible:bg-sky-50 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]"><span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-slate-50">{product.imageUrl && <Image src={product.imageUrl} alt="" fill sizes="56px" className="object-contain" unoptimized={!isFirstPartyImageUrl(product.imageUrl)} />}</span><span className="min-w-0 flex-1"><span className="line-clamp-2 text-sm font-semibold leading-5 text-slate-900">{product.name}</span><span className="block truncate text-xs text-slate-500">{product.brand?.name ?? product.category?.name ?? product.vendorName ?? ''}</span></span><span className="shrink-0 text-sm font-bold tabular-nums text-slate-900">{formatPrice(product.priceCents)}</span></Link></li>)}</ul>}
        <button type="submit" className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-semibold text-[var(--shopnest-action)] hover:bg-sky-50">View all results</button>
      </div>}
    </form>
  );
}
