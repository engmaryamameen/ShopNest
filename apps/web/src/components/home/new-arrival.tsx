import Image from 'next/image';
import Link from 'next/link';
import { ChevronRightIcon } from '@/assets/icons';
import { CategoryFeatureArrow } from '@/assets/icons/category-feature-arrow';
import { SUBCATEGORY_IMAGES } from './subcategory-images';

type RecentSubcategory = { id: string; name: string; slug: string; latestProductAt: string };

export function NewArrivals({ categories }: { categories: RecentSubcategory[] }) {
  // The API ranks every eligible subcategory. Filter before limiting so a missing
  // asset never prevents an otherwise eligible category from appearing.
  const featured = categories.filter((category) => Boolean(SUBCATEGORY_IMAGES[category.slug])).slice(0, 5);
  if (!featured.length) return null;

  return (
    <section aria-labelledby="new-arrivals-heading" className="group/arrivals mx-auto w-full min-w-0 max-w-[1376px] font-lato">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100">
        <h2 id="new-arrivals-heading" className="-mb-px border-b-2 border-[var(--shopnest-action)] pb-3 text-lg font-semibold leading-7 text-slate-600 sm:text-xl">
          New arrivals <span className="text-[var(--shopnest-action)]">by category</span>
        </h2>
        <Link
          href="/shop?sortBy=createdAt&sortOrder=desc"
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm px-1 text-xs font-medium text-slate-700 transition-[color,opacity] duration-200 hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none sm:text-sm lg:pointer-events-none lg:opacity-0 lg:group-hover/arrivals:pointer-events-auto lg:group-hover/arrivals:opacity-100 lg:group-focus-within/arrivals:pointer-events-auto lg:group-focus-within/arrivals:opacity-100"
        >
          View all <ChevronRightIcon className="size-4 text-[var(--shopnest-action)]" />
        </Link>
      </header>
      <div className={`mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 ${featured.length > 2 ? 'lg:grid-rows-[220px_220px]' : 'lg:grid-rows-[320px]'}`}>
        {featured.map((category, index) => {
          const isLead = index === 0;
          const isWide = featured.length < 4 || (featured.length === 4 && index === 1);
          const layout = isLead
            ? featured.length === 1
              ? 'col-span-2 h-[260px] lg:col-span-4 lg:h-full'
              : featured.length === 2
                ? 'col-span-2 h-[260px] lg:col-span-2 lg:h-full'
                : 'col-span-2 h-[260px] lg:col-span-2 lg:row-span-2 lg:h-full'
            : isWide
              ? 'col-span-2 h-[180px] lg:col-span-2 lg:h-full'
              : 'h-[160px] sm:h-[200px] lg:h-full';

          return (
            <Link
              key={category.id}
              href={`/shop?category=${encodeURIComponent(category.slug)}&sortBy=createdAt&sortOrder=desc`}
              aria-label={`Shop new arrivals in ${category.name}`}
              className={`group/item relative isolate block min-w-0 overflow-hidden bg-slate-100 text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--shopnest-action)] ${layout}`}
            >
              <Image
                src={SUBCATEGORY_IMAGES[category.slug]}
                alt=""
                fill
                sizes={isLead || isWide ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'}
                className="-z-20 object-cover transition-transform duration-500 ease-out group-hover/item:scale-[1.035] motion-reduce:transform-none motion-reduce:transition-none"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <span className={`absolute bottom-4 left-4 right-16 lg:bottom-6 lg:left-6 lg:right-20 ${isLead ? 'lg:left-8' : ''}`}>
                <span className="min-w-0">
                  <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.12em] text-white/90">New arrivals</span>
                  <span className={`block font-bold leading-tight ${isLead ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'}`}>{category.name}</span>
                  <span className={`mt-2 block text-sm text-white/90 ${!isLead && !isWide ? 'hidden sm:block' : ''}`}>Explore the latest additions</span>
                </span>
              </span>
              <CategoryFeatureArrow
                className={`pointer-events-none absolute bottom-4 right-4 rounded-full transition-transform duration-200 ease-out group-hover/item:rotate-45 group-active/item:rotate-45 group-active/item:scale-[0.92] group-focus-visible/item:outline-2 group-focus-visible/item:outline-offset-4 group-focus-visible/item:outline-white motion-reduce:transition-none lg:bottom-6 lg:right-6 ${isLead ? 'size-8 lg:size-10' : 'size-7 lg:size-9'}`}
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
