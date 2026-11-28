import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRightIcon, PackageIcon, MapPinIcon, ShieldCheckIcon } from '@/assets/icons';
import { StorefrontPage } from '@/components/shop/storefront-page';
import { FOCUS_RING } from '@/components/shop/nav/styles';
import { SUPPORT_EMAIL } from '@/lib/site-information';

export const metadata: Metadata = { title: 'Contact ShopNest' };
const helpLinks = [
  {
    title: 'Orders & returns',
    description:
      'Check an order’s progress or open a delivered purchase to see its return options.',
    href: '/orders',
    Icon: PackageIcon,
  },
  {
    title: 'Delivery addresses',
    description: 'Add, edit or choose a saved delivery address for your next order.',
    href: '/account/addresses',
    Icon: MapPinIcon,
  },
  {
    title: 'Account & security',
    description: 'Manage your password and review the devices signed in to your account.',
    href: '/account/security',
    Icon: ShieldCheckIcon,
  },
];

export default function ContactPage() {
  return (
    <StorefrontPage
      title="Contact"
      description="Have a question or need a hand with your purchase? Start here."
      information
    >
      <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <section aria-labelledby="help-heading">
          <h2 id="help-heading" className="text-xl font-semibold text-slate-900">
            What can we help with?
          </h2>
          <ul className="mt-5 divide-y divide-slate-100">
            {helpLinks.map(({ title, description, href, Icon }) => (
              <li key={href}>
                <Link href={href} className={`group flex gap-4 rounded-lg py-5 ${FOCUS_RING}`}>
                  <Icon className="mt-0.5 size-6 shrink-0 text-[var(--shopnest-action)]" />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-slate-900 group-hover:text-[var(--shopnest-action)]">
                      {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p>
                  </div>
                  <ArrowRightIcon className="mt-1 size-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="email-heading" className="rounded-2xl bg-[#f3f9fb] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--shopnest-action)]">
            Get in touch
          </p>
          <h2 id="email-heading" className="mt-3 text-2xl font-semibold text-slate-900">
            We’re here to help.
          </h2>
          <p className="mt-4 text-sm leading-6 text-slate-600">
            Email us about a product, an order or your experience with ShopNest. For an existing
            purchase, include the order number so we can find it.
          </p>
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=ShopNest%20support`}
            className={`mt-6 inline-block max-w-full break-all rounded text-base font-semibold text-[var(--shopnest-action)] underline decoration-sky-200 underline-offset-4 hover:decoration-current ${FOCUS_RING}`}
          >
            {SUPPORT_EMAIL}
          </a>
        </section>
      </div>
    </StorefrontPage>
  );
}
