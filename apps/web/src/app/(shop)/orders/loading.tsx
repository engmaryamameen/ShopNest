import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

function OrderCardSkeleton() {
  return <article aria-hidden="true" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3 border-b border-slate-100 bg-slate-50/60 px-4 py-4 sm:px-6">
      <div className="flex min-w-0 flex-wrap gap-x-8 gap-y-3">{[0, 1, 2].map((key) => <div key={key} className="space-y-2"><Skeleton className="h-3 w-20" /><Skeleton className="h-4 w-28" /></div>)}</div>
      <Skeleton className="h-7 w-28 rounded-full" />
    </div>
    <div className="grid gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(180px,0.55fr)] lg:gap-8">
      <div className="min-w-0"><div className="mb-3 flex justify-between"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-12" /></div><div className="space-y-3">{[0, 1].map((key) => <div key={key} className="flex items-center gap-3"><Skeleton className="size-12 shrink-0 rounded-xl" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/3" /></div></div>)}</div></div>
      <div className="min-w-0 border-t border-slate-100 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"><Skeleton className="h-4 w-28" /><div className="mt-3 space-y-3">{[0, 1].map((key) => <div key={key} className="space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/2" /></div>)}</div></div>
    </div>
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 sm:px-6"><Skeleton className="h-3 w-32" /><Skeleton className="h-4 w-36" /></div>
  </article>;
}

export default function OrdersLoading() {
  return <SkeletonStatus label="Loading your orders" className="space-y-7">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8"><div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-8 w-44" /><Skeleton className="h-4 w-80 max-w-full" /></div><Skeleton className="h-4 w-14" /></div>
    <div className="space-y-4">{[0, 1, 2].map((key) => <OrderCardSkeleton key={key} />)}</div>
  </SkeletonStatus>;
}
