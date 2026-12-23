'use client';

import Link from 'next/link';

export default function OrdersError({ reset }: { reset: () => void }) {
  return <section role="alert" className="rounded-2xl border border-slate-200 bg-slate-50/50 px-5 py-12 text-center">
    <h1 className="text-xl font-semibold text-slate-900">We couldn’t load your orders</h1>
    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">Please try again, or continue shopping and check back later.</p>
    <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
      <button type="button" onClick={reset} className="min-h-11 rounded-lg bg-sky-700 px-5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Try again</button>
      <Link href="/shop" className="inline-flex min-h-11 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Continue shopping</Link>
    </div>
  </section>;
}
