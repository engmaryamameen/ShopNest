'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { OrderBasketIcon } from '@/assets/icons';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { VerifiedBadgeIcon } from '@/components/ui/icons/product-icons';
import { api } from '@/lib/api';
import { ACCOUNT_NAV_GROUPS } from './account-navigation';

type Props = { children: React.ReactNode; fullName: string | null; email: string; avatarUrl?: string | null; verified?: boolean; vendorStatus: string | null };
type IconName = (typeof ACCOUNT_NAV_GROUPS)[number]['links'][number]['icon'];

function Icon({ name }: { name: IconName }) {
  if (name === 'box') return <OrderBasketIcon className="h-[19px] w-[19px] shrink-0 text-current" />;
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[19px] w-[19px]" {...p}>
    {name === 'home' && <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />}
    {name === 'heart' && <path d="M20.8 8.8c0 5.2-8.8 10.7-8.8 10.7S3.2 14 3.2 8.8a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9Z"/>}
    {name === 'person' && <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>}
    {name === 'pin' && <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>}
    {name === 'shield' && <><path d="M12 3 19 6v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="m9 12 2 2 4-4"/></>}
  </svg>;
}

export function AccountWorkspace({ children, fullName, email, avatarUrl, verified, vendorStatus }: Props) {
  const pathname = usePathname();
  // The root QueryClient survives account page transitions, so this count is fetched
  // once and remains available while the content pane changes.
  const orderCount = useQuery({
    queryKey: ['account-order-count'],
    queryFn: async () => (await api.listOrders()).length,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const savedName = fullName?.trim();
  const emailName = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
  const isGenericName = (value: string | undefined) => !value || /^(shopnest customer|shopnest|customer)$/i.test(value);
  const name = !isGenericName(savedName) ? savedName! : !isGenericName(emailName) ? emailName! : 'My account';
  const seller = vendorStatus !== null;

  return <div className="relative left-1/2 -my-8 min-h-[calc(100vh-150px)] w-screen max-w-[100vw] -translate-x-1/2 bg-white px-4 py-5 sm:px-6 sm:py-6 lg:px-12">
      <div className="mx-auto grid max-w-[1268px] items-start gap-5 sm:gap-7 lg:grid-cols-[228px_minmax(0,1fr)] lg:gap-8">
        <aside className="relative min-w-0 lg:sticky lg:top-6 lg:after:pointer-events-none lg:after:absolute lg:after:-right-4 lg:after:inset-y-0 lg:after:w-px lg:after:shadow-[3px_0_12px_1px_rgba(15,23,42,0.08)]" aria-label="Account navigation">
          {email && <div className="mb-4 hidden items-center gap-3 border-b border-slate-100 px-3 pb-4 lg:flex">
            <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-50 text-sm font-semibold text-sky-800 ring-1 ring-sky-100">
              {avatarUrl ? <Image src={avatarUrl} alt="" fill sizes="44px" unoptimized className="object-cover" /> : (savedName || email).slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-900">{name}</span><span className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">{email}{verified && <span className="shrink-0" title="This email address is verified."><VerifiedBadgeIcon className="size-3.5" /></span>}</span></span>
          </div>}
          <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:overflow-visible lg:px-0">
            <nav className="flex w-max gap-2 lg:w-auto lg:flex-col lg:gap-6" aria-label="Account sections">
              {ACCOUNT_NAV_GROUPS.map((group) => <div className="flex shrink-0 gap-2 lg:block lg:space-y-1" key={group.label}>
                <p className="hidden px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400 lg:block">{group.label}</p>
                {group.links.map((item) => {
                  const active = item.href === '/account' ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3 text-sm transition-colors lg:w-full ${active ? 'bg-sky-50 font-semibold text-sky-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'} ${FOCUS_RING}`}>
                    <span className="flex min-w-0 items-center gap-2.5"><Icon name={item.icon}/><span>{item.label}</span></span>
                    {item.href === '/orders' && <span aria-label={orderCount.data !== undefined ? `${orderCount.data} orders` : orderCount.isError ? 'Order count unavailable' : 'Loading order count'} className="min-w-6 rounded-full bg-white/80 px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums text-slate-600 ring-1 ring-slate-200/70">{orderCount.data ?? (orderCount.isError ? '—' : <span aria-hidden="true" className="inline-block h-3 w-3 animate-pulse rounded-full bg-slate-200 motion-reduce:animate-none" />)}</span>}
                  </Link>;
                })}
              </div>)}
            </nav>
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3 lg:mt-6 lg:pt-5">
            <Link href="/vendor" className="group flex items-start gap-2.5 rounded-xl px-3 py-3 text-sm transition-colors hover:bg-slate-50">
              <span className="mt-0.5 text-slate-500"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-[19px] w-[19px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h18l-1.5-6h-15L3 10Z"/><path d="M5 10v10h14V10M9 20v-6h6v6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/></svg></span>
              <span><span className="block font-medium text-slate-700 group-hover:text-slate-950">{seller ? 'Seller workspace' : 'Start selling on ShopNest'}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{seller ? vendorStatus === 'APPROVED' ? 'Manage your store' : 'View your application' : 'Create your own store'}</span></span>
            </Link>
          </div>
        </aside>
        <main className={`min-w-0 pb-12 ${pathname === '/orders' || pathname.startsWith('/orders/') ? '' : 'w-full max-w-[1040px]'}`}>{children}</main>
      </div>
  </div>;
}
