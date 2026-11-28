import Link from 'next/link';
import { BrandWordmark } from '@/components/shared/brand-wordmark';
import type { HeaderCategory } from '@/components/shop/nav/types';
import { SUPPORT_EMAIL } from '@/lib/site-information';

const serviceLinks = [
  { label: 'About us', href: '/about' },
  { label: 'Contact us', href: '/contact' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Your orders', href: '/orders' },
  { label: 'Wishlist', href: '/account/wishlist' },
  { label: 'Customer reviews', href: '/reviews' },
];

const footerLink = 'rounded-sm text-base font-medium leading-9 text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white';

export function StorefrontFooter({ categories = [] }: { categories?: HeaderCategory[] }) {
  const topCategories = categories.filter((category) => !category.parentId && category.isActive !== false).slice(0, 8);
  return (
    <footer className="relative mt-10 overflow-hidden bg-[#008ECC] font-lato text-white lg:mt-[60px]">
      <div aria-hidden="true" className="pointer-events-none absolute right-[-162px] top-[-118px] hidden size-[467px] rounded-full border border-[#05ABF3] lg:block">
        <div className="absolute inset-[15px] rounded-full bg-[#0C9BDA]" />
      </div>
      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 py-10 sm:gap-x-10 sm:py-14 lg:grid-cols-[1.2fr_1fr_1fr_0.6fr] lg:py-20">
          <div className="col-span-2 max-w-xs lg:col-span-1">
            <Link href="/" aria-label="ShopNest home" className="inline-flex items-center rounded-sm text-[32px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white [&>span>span]:!text-white"><BrandWordmark /></Link>
            <p className="mt-5 text-base leading-7">Discover products for every part of your day.</p>
            <h2 className="mt-7 text-lg font-bold">Contact us</h2>
            <a href={`mailto:${SUPPORT_EMAIL}`} className={`${footerLink} mt-1 inline-block break-all underline underline-offset-4`}>{SUPPORT_EMAIL}</a>
          </div>
          {topCategories.length > 0 && <div className="min-w-0">
            <h2 className="w-fit max-w-full border-b-[3px] border-white pb-3 text-xl font-semibold">Shop categories</h2>
            <ul className="mt-4 list-inside list-disc">{topCategories.map((category) => <li key={category.id}><Link href={`/shop?category=${encodeURIComponent(category.slug)}`} className={footerLink}>{category.name}</Link></li>)}</ul>
          </div>}
          <div className="min-w-0">
            <h2 className="w-fit max-w-full border-b-[3px] border-white pb-3 text-xl font-semibold">Customer services</h2>
            <ul className="mt-4 list-inside list-disc">{serviceLinks.map((link) => <li key={link.href}><Link href={link.href} className={footerLink}>{link.label}</Link></li>)}</ul>
          </div>
        </div>
        <div className="border-t border-white/30 py-6 text-center text-sm">© {new Date().getFullYear()} ShopNest. All rights reserved.</div>
      </div>
    </footer>
  );
}
