import Link from 'next/link';
import { ChevronRightIcon } from '@/assets/icons';
import { StorefrontProductCard } from './storefront-product-card';
import type { ProductCardData } from './product.types';

/** A compact selection of products not already shown in the first rail. */
export function ProductSection({ products, viewAllHref }: {
  products: ProductCardData[];
  viewAllHref: string;
}) {
  if (!products.length) return null;

  return (
    <section aria-labelledby="explore-products-title" className="group/explore mx-auto w-full min-w-0 max-w-[1376px] font-lato">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100">
        <h2 id="explore-products-title" className="-mb-px border-b-2 border-[var(--shopnest-action)] pb-3 text-lg font-semibold leading-7 text-slate-600 sm:text-xl">
          Explore more <span className="text-[var(--shopnest-action)]">products</span>
        </h2>
        <Link href={viewAllHref} aria-label="View all products" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-sm px-1 text-xs font-medium text-slate-700 transition-opacity hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none sm:text-sm lg:opacity-0 lg:group-hover/explore:opacity-100 lg:focus-visible:opacity-100 lg:group-focus-within/explore:opacity-100">
          View all <ChevronRightIcon className="size-4 text-[var(--shopnest-action)]" />
        </Link>
      </header>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {products.slice(0, 8).map((product, index) => (
          <div key={product.id} className={index >= 4 ? 'hidden lg:block' : 'min-w-0'}>
            <StorefrontProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}
