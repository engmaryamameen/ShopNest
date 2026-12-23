'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import type { UserIdentity } from '@/store/user.store';
import { DeliveryPinIcon, GridIcon, HeartIcon, OrderBasketIcon, ShieldCheckIcon, SignOutIcon, TagIcon, UserIcon } from '@/assets/icons';
import { VerifiedBadgeIcon } from '@/components/ui/icons/product-icons';
import { FOCUS_RING } from './styles';
import { ACCOUNT_NAV_GROUPS } from '@/components/shop/account/account-navigation';
import type { AccountMenuIconName } from '@/components/shop/account/account-navigation';

function MenuIcon({ name, className }: { name: AccountMenuIconName; className: string }) {
  if (name === 'grid') return <GridIcon className={className} />;
  if (name === 'box') return <OrderBasketIcon className={className} />;
  if (name === 'heart') return <HeartIcon className={className} />;
  if (name === 'user') return <UserIcon className={className} />;
  if (name === 'pin') return <DeliveryPinIcon className={className} />;
  return <ShieldCheckIcon className={className} />;
}

export function AccountContent({
  currentUser,
  onClose,
  onSignOut,
  mobile = false,
}: {
  currentUser: UserIdentity;
  onClose: () => void;
  onSignOut: () => void;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const rowClass = (href: string) => {
    const active = href === '/account' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
    return `flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors duration-150 ${active ? 'bg-sky-50 text-sky-800' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-950'} ${FOCUS_RING}`;
  };

  return <div className={mobile ? 'px-5 pb-5' : 'p-2'}>
    {mobile && <div className="mb-3 flex items-center gap-3 border-b border-slate-100 px-1 pb-4 pt-2">
      <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-50 text-sm font-semibold text-sky-800 ring-1 ring-sky-100">
        {currentUser.avatarUrl ? <Image src={currentUser.avatarUrl} alt="" fill sizes="44px" unoptimized className="object-cover" /> : (currentUser.fullName?.trim() || currentUser.email).slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">Signed in as</span>
        <span className="mt-0.5 block truncate text-sm font-semibold text-slate-900">{currentUser.fullName?.trim() || currentUser.email}</span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-slate-500"><span className="truncate">{currentUser.email}</span>{currentUser.emailVerifiedAt && <span className="inline-flex shrink-0" title="This email address has been verified." aria-label="Email verified"><VerifiedBadgeIcon className="size-3.5" /></span>}</span>
      </span>
    </div>}

    <nav aria-label="Account navigation" className="space-y-1">
      {ACCOUNT_NAV_GROUPS.map((group, index) => <div key={group.label} role="group" aria-label={group.label} className={index ? 'border-t border-slate-100 pt-1' : ''}>
        {group.links.map((item) => {
          const href = item.href;
          const label = item.menuLabel;
          return <Link key={href} href={href} onClick={onClose} aria-current={pathname === href ? 'page' : undefined} className={rowClass(href)}>
            <MenuIcon name={item.menuIcon} className="h-5 w-5 shrink-0 text-current" />
            <span className="truncate">{label}</span>
          </Link>;
        })}
      </div>)}

      {currentUser.role === 'VENDOR' && <div role="group" aria-label="Seller access" className="border-t border-slate-100 pt-1">
        <Link href="/vendor" onClick={onClose} aria-current={pathname === '/vendor' || pathname.startsWith('/vendor/') ? 'page' : undefined} className={rowClass('/vendor')}>
          <TagIcon className="h-[18px] w-[18px] shrink-0 text-current" /><span>Vendor dashboard</span>
        </Link>
      </div>}

      {(currentUser.role === 'ADMIN' || currentUser.role === 'SUPER_ADMIN') && <div role="group" aria-label="Administrative access" className="border-t border-slate-100 pt-1">
        <Link href="/admin" onClick={onClose} aria-current={pathname === '/admin' || pathname.startsWith('/admin/') ? 'page' : undefined} className={rowClass('/admin')}>
          <GridIcon className="h-[18px] w-[18px] shrink-0 text-current" /><span>Admin dashboard</span>
        </Link>
      </div>}

      <div role="group" aria-label="Session" className="border-t border-slate-100 pt-1">
        <button type="button" onClick={() => { onClose(); onSignOut(); }} className={`flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-medium text-rose-700 transition-colors hover:bg-rose-50 hover:text-rose-800 ${FOCUS_RING}`}>
          <SignOutIcon className="h-5 w-5 shrink-0" /> Sign out
        </button>
      </div>
    </nav>
  </div>;
}
