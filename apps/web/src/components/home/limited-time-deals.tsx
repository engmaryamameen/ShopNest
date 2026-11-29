'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRightIcon } from '@/assets/icons';
import { ProductArrowIcon } from '@/components/ui/icons/product-icons';
import { HorizontalFadeScroll } from '@/components/shared/horizontal-fade-effect';
import { StorefrontProductCard } from '@/components/product/storefront-product-card';
import type { LimitedTimeDealResponse } from '@/lib/api-types';

const MAX_TIMEOUT = 2_147_000_000;

/** Remove expired deals immediately and ask the server for fresh prices and rankings. */
function useActiveDeals(deals: LimitedTimeDealResponse[]) {
  const router = useRouter();
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setNow(Date.now());
        router.refresh();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [router]);
  useEffect(() => {
    if (!now) return;
    const earliest = Math.min(...deals.map((deal) => Date.parse(deal.endsAt)).filter((time) => Number.isFinite(time) && time > now));
    if (!Number.isFinite(earliest)) return;
    const timer = window.setTimeout(() => {
      const current = Date.now();
      setNow(current);
      if (current >= earliest) router.refresh();
    }, Math.min(Math.max(earliest - now + 50, 0), MAX_TIMEOUT));
    return () => window.clearTimeout(timer);
  }, [deals, now, router]);
  return deals.filter((deal) => Number.isFinite(Date.parse(deal.endsAt)) && (!now || Date.parse(deal.endsAt) > now));
}

function DealCard({ deal }: { deal: LimitedTimeDealResponse }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [deal.endsAt]);
  const remaining = now === null ? null : Math.max(0, Math.ceil((Date.parse(deal.endsAt) - now) / 1000));
  const days = remaining === null ? 0 : Math.floor(remaining / 86400);
  const hours = remaining === null ? 0 : Math.floor((remaining % 86400) / 3600);
  const minutes = remaining === null ? 0 : Math.floor((remaining % 3600) / 60);
  const seconds = remaining === null ? 0 : remaining % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  const countdown = remaining === null ? null : `${days ? `${days}d ` : ''}${pad(hours)}h ${pad(minutes)}m${remaining <= 86400 ? ` ${pad(seconds)}s` : ''}`;
  const countdownColor = remaining !== null && remaining <= 3600
    ? 'text-[#DC2626]'
    : remaining !== null && remaining <= 86400 ? 'text-amber-700' : 'text-slate-600';
  return (
    <div className="h-full min-w-0 snap-start">
      <StorefrontProductCard product={deal} beforeActions={
        <time dateTime={deal.endsAt} aria-label={`Offer ends ${new Date(deal.endsAt).toUTCString()}`} className={`flex items-center gap-1.5 text-[13px] tabular-nums ${countdownColor}`}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 shrink-0">
            <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
          </svg>
          <span aria-hidden="true">Ends in</span>
          <span aria-hidden="true" className="ml-auto whitespace-nowrap pl-2 text-right font-semibold">{countdown ?? '—'}</span>
        </time>
      } />
    </div>
  );
}

export function LimitedTimeDeals({ deals }: { deals: LimitedTimeDealResponse[] }) {
  const active = useActiveDeals(deals);
  const railRef = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ canScrollLeft: false, canScrollRight: false });
  if (!active.length) return null;

  return (
    <section aria-labelledby="limited-deals-heading" className="group/limited mx-auto w-full min-w-0 max-w-[1376px] font-lato">
      <header className="flex items-center justify-between gap-4 border-b border-slate-100">
        <h2 id="limited-deals-heading" className="-mb-px border-b-2 border-[var(--shopnest-action)] pb-3 text-lg font-semibold leading-7 text-slate-600 sm:text-xl">
          Limited-time <span className="text-[var(--shopnest-action)]">deals</span>
        </h2>
        <div className="flex shrink-0 items-center gap-3 lg:pb-2">
          <Link href="/shop?collection=limited" className="inline-flex min-h-11 items-center gap-1 rounded-sm px-1 text-xs font-medium text-slate-700 transition-opacity hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none sm:text-sm lg:pointer-events-none lg:opacity-0 lg:group-hover/limited:pointer-events-auto lg:group-hover/limited:opacity-100 lg:group-focus-within/limited:pointer-events-auto lg:group-focus-within/limited:opacity-100">View all <ChevronRightIcon className="size-4 text-[var(--shopnest-action)]" /></Link>
          <div className="hidden items-center gap-2 lg:flex">
            {(['previous', 'next'] as const).map((direction) => (
              <button key={direction} type="button" aria-label={`${direction === 'previous' ? 'Previous' : 'Next'} limited-time deals`} disabled={direction === 'previous' ? !scroll.canScrollLeft : !scroll.canScrollRight} onClick={() => railRef.current?.scrollBy({ left: railRef.current.clientWidth * 1.2 * (direction === 'next' ? 1 : -1), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} className="grid size-9 place-items-center rounded-full bg-[#f5f5f5] text-slate-800 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-[#f5f5f5] motion-reduce:transition-none">
                <ProductArrowIcon className={`size-4 ${direction === 'previous' ? 'rotate-180' : ''}`} />
              </button>
            ))}
          </div>
        </div>
      </header>
      <HorizontalFadeScroll scrollRef={railRef} onScrollStateChange={setScroll} fadeSize="compact" className="mt-5" viewportClassName="grid auto-cols-[min(46vw,210px)] grid-flow-col gap-3 overflow-x-auto scroll-smooth scroll-px-0.5 snap-x snap-proximity px-0.5 pb-4 pt-0.5 motion-reduce:scroll-auto sm:auto-cols-[min(30vw,230px)] sm:gap-4 lg:auto-cols-[280px]">
        {active.map((deal) => <DealCard key={deal.id} deal={deal} />)}
      </HorizontalFadeScroll>
    </section>
  );
}

export function LimitedTimeDealGrid({ deals }: { deals: LimitedTimeDealResponse[] }) {
  const active = useActiveDeals(deals);
  if (!active.length) return <p className="text-sm text-slate-500">These offers have ended. Please refresh to see current deals.</p>;
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{active.map((deal) => <DealCard key={deal.id} deal={deal} />)}</div>;
}
