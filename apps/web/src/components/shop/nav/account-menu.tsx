'use client';

import Link from 'next/link';
import Image from 'next/image';

import { ChevronDownIcon, SignOutIcon, UserIcon } from '@/assets/icons';

import type { UserIdentity } from '@/store/user.store';

import { FOCUS_RING } from './styles';
import { usePopover } from './use-popover';
import { usePresence } from './use-presence';
import { AccountContent } from './account-content';
import { MobileBottomSheet } from '@/components/shared/mobile-bottom-sheat';

type AccountMenuProps = {
  currentUser: UserIdentity | null;
  onSignOut: () => void;
};

export function AccountMenu({ currentUser, onSignOut }: AccountMenuProps) {
  const popover = usePopover<HTMLDivElement, HTMLButtonElement>();
  const desktopPresence = usePresence(popover.open, 160);

  if (!currentUser) {
    return (
      <Link
        href="/login"
        scroll={false}
        aria-label="Sign in"
        className={`
          flex h-10 w-10 shrink-0 items-center justify-center gap-[7px]
          rounded-xl border border-slate-200/80
          lg:w-auto lg:border-transparent lg:px-2
           text-black
          transition-colors duration-200
          hover:opacity-80
          focus-visible:outline-none focus-visible:bg-sky-50 focus-visible:underline
        `}
      >
        <UserIcon className="h-5 w-5 shrink-0" />
        <span className="hidden text-[15px] font-normal leading-[18px] lg:block ">Login</span>
      </Link>
    );
  }

  const avatar = currentUser.avatarUrl ? (
    <Image src={currentUser.avatarUrl} alt="" fill sizes="36px" unoptimized className="object-cover" />
  ) : (
    <span aria-hidden="true" className="text-xs font-semibold text-sky-800">
      {(currentUser.fullName?.trim() || currentUser.email).slice(0, 1).toUpperCase()}
    </span>
  );

  return (
    <div ref={popover.rootRef} className="relative shrink-0">
      {/* Account trigger */}
      <button
        ref={popover.triggerRef}
        type="button"
        onClick={popover.toggle}
        aria-haspopup="menu"
        aria-expanded={popover.open}
        className={`
          flex h-10 w-10 items-center justify-center gap-[8px]
          rounded-xl border border-slate-200/80
          lg:h-11 lg:w-auto lg:border-transparent lg:px-2.5
          text-black
          transition-colors duration-200
          cursor-pointer


          ${FOCUS_RING}
        `}
      >
        <span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-50 ring-1 ring-sky-100 lg:size-9">{avatar}</span>

        <div className="hidden min-w-0 text-left lg:block">
          <span
            className="
              block
              text-[10px] font-normal leading-[14px]
              text-black/40
            "
          >
            Welcome back
          </span>

          <span
            className="
              block max-w-[135px] truncate
              text-[12px] font-medium leading-[18px]
              text-black
            "
          >
            {currentUser.fullName?.trim() || currentUser.email}
          </span>
        </div>

        <ChevronDownIcon
          className={`
            hidden h-3 w-3 shrink-0
            text-black/45
            transition-transform duration-200
            lg:block

            ${popover.open ? 'rotate-180' : ''}
          `}
        />
      </button>

      {/* Desktop */}
      {desktopPresence.mounted && (
        <div
          className={`
            absolute right-0 top-[calc(100%+8px)]
            z-50
            hidden w-[272px] max-w-[calc(100vw-24px)]
            origin-top-right
            rounded-2xl
            border border-slate-200/90
            bg-white
            shadow-[0_16px_44px_rgba(15,23,42,0.14)]
            transition-[opacity,transform]
            duration-160
            ease-smooth
            lg:block

            ${
              desktopPresence.entered
                ? 'translate-y-0 scale-100 opacity-100'
                : 'pointer-events-none -translate-y-1 scale-[0.98] opacity-0'
            }
          `}
        >
          <AccountContent currentUser={currentUser} onClose={popover.close} onSignOut={onSignOut} />
        </div>
      )}

      {/* Mobile — always mounted so its own open/close transition can play */}
      <MobileBottomSheet open={popover.open} onClose={popover.close} title="Account">
        <AccountContent
          currentUser={currentUser}
          onClose={popover.close}
          onSignOut={onSignOut}
          mobile
        />
      </MobileBottomSheet>
    </div>
  );
}
