import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRightIcon, GridIcon, TagIcon, PackageIcon } from '@/assets/icons';
import { StorefrontPage } from '@/components/shop/storefront-page';
import { FOCUS_RING } from '@/components/shop/nav/styles';

export const metadata: Metadata = { title: 'About ShopNest' };

const steps = [
  {
    title: 'Find your next favorite',
    description:
      'Explore departments, browse brands or search for a specific product. Your next find can start anywhere.',
    Icon: GridIcon,
  },
  {
    title: 'Choose the offer that fits',
    description:
      'View seller offers, prices and available stock on the product page before adding an item to your cart.',
    Icon: TagIcon,
  },
  {
    title: 'Keep everything in one place',
    description:
      'Follow your orders, manage delivery addresses and request returns for eligible purchases from your account.',
    Icon: PackageIcon,
  },
];

export default function AboutPage() {
  return (
    <StorefrontPage
      title="About ShopNest"
      description="Everyday finds. More choice. One place to shop across marketplace sellers."
      information
    >
      <section className="grid gap-8 rounded-2xl bg-[#f3f9fb] p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <h2 className="max-w-lg text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[40px]">
          A marketplace built around how you shop.
        </h2>
        <div className="space-y-5 text-base leading-7 text-slate-600">
          <p>
            ShopNest brings products from different sellers into a single catalog, from everyday
            essentials to something a little more unexpected.
          </p>
          <p>
            Explore the product details, compare available offers and decide what works for you. The
            seller, price and stock information stay close to the choices you make.
          </p>
          <Link
            href="/shop"
            className={`inline-flex min-h-10 items-center gap-2 rounded font-semibold text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
          >
            Explore the shop
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>
      </section>
      <section aria-labelledby="shopping-heading" className="mt-12">
        <h2 id="shopping-heading" className="text-2xl font-semibold text-slate-900">
          From discovery to delivery
        </h2>
        <div className="mt-6 grid gap-8 sm:grid-cols-3">
          {steps.map(({ title, description, Icon }) => (
            <article key={title} className="border-t border-slate-200 pt-6">
              <Icon className="mb-4 size-6 text-[var(--shopnest-action)]" />
              <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
            </article>
          ))}
        </div>
      </section>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-5 border-t border-slate-100 pt-7">
        <p className="text-slate-600">A question about shopping with us?</p>
        <Link
          href="/contact"
          className={`inline-flex min-h-10 items-center gap-2 rounded font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
        >
          Get in touch
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
    </StorefrontPage>
  );
}
