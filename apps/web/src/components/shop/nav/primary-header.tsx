import { MenuIcon } from '@/assets/icons';

import type { UserIdentity } from '@/store/user.store';

import { AccountMenu } from './account-menu';
import { BrandLogo } from './brand-logo';
import { CartLink } from './cart-link';
import { LocationDisplay } from './location-display';
import { NavMenu } from './nav-menu';
import { SearchBar } from './search-bar';
import { FOCUS_RING } from './styles';
import type { HeaderCategory } from './types';
import type { DeliveryLocation } from './delivery-location';

interface PrimaryHeaderProps {
  categories: HeaderCategory[];
  currentUser: UserIdentity | null;
  cartCount: number;
  onSignOut: () => void;
  onOpenMenu: () => void;
  location: DeliveryLocation | null;
  onChooseLocation: () => void;
}

export function PrimaryHeader({
  categories,
  currentUser,
  cartCount,
  onSignOut,
  onOpenMenu,
  location,
  onChooseLocation,
}: PrimaryHeaderProps) {
  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 font-lato sm:px-6">
      <div
        className="
          grid grid-cols-[minmax(0,1fr)_auto] items-center
          gap-x-3 gap-y-2 py-3
          xl:grid-cols-[auto_minmax(0,1fr)_auto]
          xl:gap-x-6 xl:py-4
        "
      >
        <div className="flex min-w-0 items-center gap-8 xl:gap-10">
          <div className="shrink-0">
            <BrandLogo />
          </div>
          <NavMenu />
        </div>

        <div
          className="
            flex shrink-0 items-center justify-end gap-1
            xl:col-start-3 xl:row-start-1 xl:gap-2
          "
        >
          <LocationDisplay location={location} onOpen={onChooseLocation} />

          <AccountMenu currentUser={currentUser} onSignOut={onSignOut} />

          <CartLink count={cartCount} />
        </div>

        <div
          className="
            col-span-2 row-start-2 flex min-w-0 items-center gap-2
            xl:col-span-1 xl:col-start-2 xl:row-start-1
          "
        >
          {/* Mobile menu */}
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className={`
              grid h-11 w-11
              shrink-0 place-items-center
              rounded-xl border border-slate-200/80
              bg-white
              text-slate-700
              transition-colors
              hover:bg-sky-50 hover:text-[var(--shopnest-action)]

              lg:hidden

              ${FOCUS_RING}
            `}
          >
            <MenuIcon className="h-[18px] w-[18px]" />
          </button>

          {/* Search */}
          <SearchBar
            categories={categories}
            className="
              min-w-0 flex-1

              xl:mx-auto xl:max-w-[560px]
            "
          />
        </div>
      </div>
    </div>
  );
}
