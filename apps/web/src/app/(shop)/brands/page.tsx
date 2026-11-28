import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRightIcon, SearchIcon } from '@/assets/icons';
import {
  StorefrontPage,
  StorefrontDataError,
  StorefrontEmptyState,
} from '@/components/shop/storefront-page';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { api } from '@/lib/api';

export const metadata: Metadata = { title: 'Brands · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';
  const brands = await api.listBrands().catch(() => null);
  const filtered = brands?.filter((brand) =>
    brand.name.toLocaleLowerCase('en-US').includes(query.toLocaleLowerCase('en-US')),
  );
  return (
    <StorefrontPage
      title="Brands"
      description="Find a familiar name or discover something new. Choose a brand to explore its products."
    >
      {!brands || !filtered ? (
        <StorefrontDataError href="/brands" subject="brands" />
      ) : (
        <>
          <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              {filtered.length.toLocaleString('en-US')} brand{filtered.length === 1 ? '' : 's'}
              {query ? ' found' : ''}
            </p>
            <form
              action="/brands"
              method="get"
              role="search"
              aria-label="Find a brand"
              className="flex w-full max-w-sm items-center rounded-xl border border-slate-200 bg-white focus-within:border-[var(--shopnest-action)] focus-within:ring-2 focus-within:ring-sky-100"
            >
              <label htmlFor="brand-query" className="sr-only">
                Find a brand
              </label>
              <input
                id="brand-query"
                name="q"
                defaultValue={query}
                maxLength={100}
                placeholder="Find a brand"
                className="min-h-11 min-w-0 flex-1 rounded-l-xl bg-transparent px-4 text-sm outline-none"
              />
              <button
                type="submit"
                aria-label="Search brands"
                className={`grid size-11 shrink-0 place-items-center rounded-r-xl text-slate-500 hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}
              >
                <SearchIcon className="size-[18px]" />
              </button>
            </form>
          </div>
          {filtered.length === 0 ? (
            <StorefrontEmptyState
              title={query ? 'No matching brands' : 'Brands are on their way'}
              description={
                query
                  ? 'Try another name or return to all brands.'
                  : 'Explore the product catalog while the brand directory grows.'
              }
              href={query ? '/brands' : '/shop'}
              action={query ? 'View all brands' : 'Browse products'}
            />
          ) : (
            <ul className="grid gap-x-7 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((brand) => (
                <li key={brand.id} className="border-b border-slate-100">
                  <Link
                    href={`/shop?brand=${encodeURIComponent(brand.slug)}`}
                    className={`group flex min-h-[76px] items-center gap-4 rounded-lg py-4 ${FOCUS_RING}`}
                  >
                    <span
                      aria-hidden="true"
                      className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f3f9fb] text-sm font-semibold text-[var(--shopnest-action)]"
                    >
                      {brand.name.slice(0, 1).toLocaleUpperCase('en-US')}
                    </span>
                    <span className="min-w-0 flex-1 break-words text-[15px] font-medium text-slate-700 group-hover:text-[var(--shopnest-action)]">
                      {brand.name}
                    </span>
                    <ArrowRightIcon className="size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </StorefrontPage>
  );
}
