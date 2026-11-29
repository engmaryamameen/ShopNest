import { ProductGridSkeleton } from '@/components/product/product-grid-layout';
import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export function DiscoverySkeleton() {
  return <SkeletonStatus label="Loading product listing" className="mx-auto flex max-w-[1376px] gap-6 xl:gap-8">
    <aside aria-hidden="true" className="hidden w-[240px] shrink-0 space-y-6 lg:block xl:w-[260px]"><Skeleton className="h-7 w-24" /><Skeleton className="h-10 w-full" />{[0, 1, 2].map((i) => <div key={i} className="space-y-3 border-t border-slate-100 pt-5"><Skeleton className="h-4 w-28" /><Skeleton className="h-10 w-full" />{[0, 1, 2].map((j) => <Skeleton key={j} className="h-4 w-3/4" />)}</div>)}</aside>
    <section aria-hidden="true" className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-4"><div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-20" /></div><div className="flex gap-2"><Skeleton className="h-11 w-24" /><Skeleton className="h-11 w-40" /></div></div><div className="mt-6 flex gap-2 overflow-hidden">{[110, 160, 145, 120, 155, 100].map((width, i) => <Skeleton key={i} className={`h-10 shrink-0 rounded-full ${width > 140 ? 'w-36' : 'w-28'}`} />)}</div><div className="mt-6 border-t border-slate-100 pt-6"><ProductGridSkeleton /></div></section>
  </SkeletonStatus>;
}
