import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRightIcon } from '@/assets/icons';
import { FOCUS_RING } from './nav/styles';
import { INFORMATION_NAVIGATION_LINKS } from './nav/navigation-links';

export function StorefrontPage({
  title,
  description,
  children,
  information = false,
}: {
  title: string;
  description: string;
  children: ReactNode;
  information?: boolean;
}) {
  return (
    <div className="mx-auto max-w-6xl font-lato">
      <StorefrontBreadcrumb title={title} />
      <header className="mb-10 max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
        <p className="mt-3 text-base leading-7 text-slate-600">{description}</p>
      </header>
      {children}
      {information && <InformationNavigation />}
    </div>
  );
}

export function StorefrontBreadcrumb({ title }: { title: string }) {
  return <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-slate-500">
    <ol className="flex flex-wrap items-center gap-2">
      <li><Link href="/" className={`rounded hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}>Home</Link></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page" className="text-slate-700">{title}</li>
    </ol>
  </nav>;
}

export function InformationNavigation() {
  return (
    <nav
      aria-label="About and support"
      className="mt-14 flex flex-wrap gap-x-6 gap-y-3 border-t border-slate-100 py-6 text-sm text-slate-600"
    >
      {INFORMATION_NAVIGATION_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`rounded hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

export function StorefrontEmptyState({
  title,
  description,
  href = '/shop',
  action = 'Browse products',
}: {
  title: string;
  description: string;
  href?: string;
  action?: string;
}) {
  return (
    <section className="rounded-2xl bg-slate-50 px-6 py-12 text-center sm:px-10">
      <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">{description}</p>
      <Link
        href={href}
        className={`mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl shopnest-primary px-5 py-2.5 text-sm font-semibold ${FOCUS_RING}`}
      >
        {action}
        <ArrowRightIcon className="size-4" />
      </Link>
    </section>
  );
}

export function StorefrontDataError({ href, subject }: { href: string; subject: string }) {
  return (
    <section role="alert" className="rounded-2xl bg-slate-50 px-6 py-10">
      <h2 className="text-xl font-semibold text-slate-900">We couldn’t load {subject}</h2>
      <p className="mt-3 text-sm text-slate-600">Please try again in a moment.</p>
      <form action={href} method="get">
        <button
          type="submit"
          className={`mt-5 min-h-11 rounded-xl shopnest-primary px-5 py-2.5 text-sm font-semibold ${FOCUS_RING}`}
        >
          Try again
        </button>
      </form>
    </section>
  );
}

export function StorefrontPagination({
  href,
  page,
  limit,
  total,
}: {
  href: string;
  page: number;
  limit: number;
  total: number;
}) {
  const pages = Math.ceil(total / limit);
  if (pages < 2 && page === 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-6 text-sm text-slate-600"
    >
      <span>
        Page {page} of {Math.max(pages, 1)}
      </span>
      <div className="flex gap-3">
        {page > 1 && (
          <Link
            href={`${href}?page=${page - 1}`}
            className={`inline-flex min-h-10 items-center rounded-lg px-4 hover:bg-slate-50 ${FOCUS_RING}`}
          >
            Previous
          </Link>
        )}
        {page < pages && (
          <Link
            href={`${href}?page=${page + 1}`}
            className={`inline-flex min-h-10 items-center rounded-lg px-4 text-[var(--shopnest-action)] hover:bg-sky-50 ${FOCUS_RING}`}
          >
            Next
          </Link>
        )}
      </div>
    </nav>
  );
}
