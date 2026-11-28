import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRightIcon } from '@/assets/icons';
import { StorefrontPage } from '@/components/shop/storefront-page';
import { FaqList } from '@/components/shop/faq-list';
import { FOCUS_RING } from '@/components/shop/nav/styles';

export const metadata: Metadata = { title: 'Frequently asked questions · ShopNest' };

export default function FaqsPage() {
  return (
    <StorefrontPage
      title="Frequently asked questions"
      description="Quick answers about products, orders and shopping with ShopNest."
      information
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-16">
        <FaqList />
        <aside className="rounded-2xl bg-[#f3f9fb] p-6">
          <h2 className="text-lg font-semibold text-slate-900">Still have a question?</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            We can help you find the next step for your order, account or product question.
          </p>
          <Link
            href="/contact"
            className={`mt-4 inline-flex min-h-10 items-center gap-2 rounded text-sm font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
          >
            Contact us
            <ArrowRightIcon className="size-4" />
          </Link>
        </aside>
      </div>
    </StorefrontPage>
  );
}
