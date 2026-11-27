import Link from 'next/link';
import { OfferBadgeIcon, TrackOrderIcon } from '@/assets/icons';

const shortcutClassName =
  'inline-flex min-h-10 items-center gap-2 rounded-sm text-slate-600 transition-colors hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]';

/** Quiet announcement on mobile; useful account shortcuts on larger screens. */
export function UtilityBar() {
  return (
    <aside
      aria-label="Store announcement"
      className="border-b border-slate-200/60 bg-[#f5f9fc] font-lato text-xs leading-4 text-slate-500"
    >
      <div className="mx-auto flex min-h-10 max-w-[1600px] items-center justify-between gap-6 px-4 sm:px-6">
        <p className="min-w-0 flex-1 py-2 text-center lg:text-left">
          <span className="font-semibold text-slate-700">Great finds start at ShopNest!</span>{' '}
          <span
            className="hidden lg:inline"
            title="Discover new arrivals from marketplace sellers."
          >
            Discover new arrivals from marketplace sellers.
          </span>{' '}
          <Link
            href="/shop"
            className="whitespace-nowrap rounded-sm font-semibold text-[var(--shopnest-action)] underline underline-offset-2 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]"
          >
            Shop now
          </Link>
        </p>
        <nav
          aria-label="Store shortcuts"
          className="hidden shrink-0 items-center gap-4 whitespace-nowrap lg:flex"
        >
          <Link href="/orders" className={shortcutClassName}>
            <TrackOrderIcon className="size-[18px] text-[var(--shopnest-action)]" />
            Track your order
          </Link>
          <span aria-hidden="true" className="h-3 w-px bg-slate-200" />
          <Link href="/shop" className={shortcutClassName}>
            <OfferBadgeIcon className="size-[18px] text-[var(--shopnest-action)]" />
            All offers
          </Link>
        </nav>
      </div>
    </aside>
  );
}
