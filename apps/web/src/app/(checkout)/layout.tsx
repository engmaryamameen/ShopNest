import Link from 'next/link';
import type { ReactNode } from 'react';
import { BrandWordmark } from '@/components/shared/brand-wordmark';

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-white font-lato">
    <header className="flex h-16 items-center justify-center border-b border-slate-100 bg-white">
      <nav aria-label="ShopNest"><Link href="/shop" aria-label="ShopNest home" className="inline-block text-[34px] leading-none focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--shopnest-action)]"><BrandWordmark /></Link></nav>
    </header>
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">{children}</main>
  </div>;
}
