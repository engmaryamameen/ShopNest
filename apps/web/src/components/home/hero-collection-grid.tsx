import Link from 'next/link';
import type { HeroCollectionItem } from './hero-features.types';
import { HeroProductRotation } from './hero-product-rotation';

export function HeroCollectionGrid({
  title,
  href,
  items,
}: {
  title: string;
  href: string;
  items: HeroCollectionItem[];
}) {
  return (
    <article
      aria-label={title}
      className="min-w-0 self-start rounded-xl bg-white px-4 pb-4 pt-5 shadow-[0_1px_3px_rgb(0_0_0/20%)] sm:px-5 sm:pb-[17px] sm:pt-6"
    >
      <header className="mb-3 flex items-center justify-between gap-2 px-1 sm:mb-[13px] sm:gap-3">
        <h2 className="text-lg font-semibold leading-7 tracking-tight text-slate-900 sm:text-xl">{title}</h2>
        <Link
          href={href}
          aria-label={`See more ${title.toLowerCase()}`}
          className="shrink-0 rounded-sm text-sm font-semibold text-[var(--shopnest-action)] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]"
        >
          See more
        </Link>
      </header>
      <div className="grid grid-cols-2 gap-3">
        {items.slice(0, 4).map((item) => (
          <HeroProductRotation key={item.id} variant="tile" title={item.label} products={item.products} />
        ))}
      </div>
    </article>
  );
}
