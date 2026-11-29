import type { UserIdentity } from '@/store/user.store';

import { AccountMenu } from './account-menu';
import { BrandLogo } from './brand-logo';
import { CartLink } from './cart-link';
import { LocationDisplay } from './location-display';
import { NavMenu } from './nav-menu';
import { SearchBar } from './search-bar';
import { MenuButton } from './menu-button';
import type { HeaderCategory } from './types';
import type { DeliveryLocation } from './delivery-location';

interface PrimaryHeaderProps {
  categories: HeaderCategory[];
  currentUser: UserIdentity | null;
  cartCount: number;
  onSignOut: () => void;
  onOpenMenu: () => void;
  onOpenCart: () => void;
  menuOpen: boolean;
  menuId: string;
  location: DeliveryLocation | null;
  onChooseLocation: () => void;
}

export function PrimaryHeader({
  categories,
  currentUser,
  cartCount,
  onSignOut,
  onOpenMenu,
  onOpenCart,
  menuOpen,
  menuId,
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
          <div className="flex shrink-0 items-center gap-3">
            <MenuButton
              onOpen={onOpenMenu}
              expanded={menuOpen}
              controls={menuId}
              className="hidden lg:grid"
            />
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

          <CartLink count={cartCount} onOpen={onOpenCart} signedIn={Boolean(currentUser)} />
        </div>

        <div
          className="
            col-span-2 row-start-2 flex min-w-0 items-center gap-2
            xl:col-span-1 xl:col-start-2 xl:row-start-1
          "
        >
          <MenuButton
            onOpen={onOpenMenu}
            expanded={menuOpen}
            controls={menuId}
            className="grid lg:hidden"
          />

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
