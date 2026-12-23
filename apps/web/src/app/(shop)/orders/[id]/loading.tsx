import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function OrderDetailsLoading() {
  return <SkeletonStatus label="Loading order details" className="mx-auto max-w-2xl">
    <div className="mb-8 flex items-start justify-between gap-4" aria-hidden="true">
      <div className="min-w-0 flex-1 space-y-3">
        <Skeleton className="h-9 w-56 max-w-full" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
    </div>
    <div className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white" aria-hidden="true">
      <div className="border-b px-6 py-4"><Skeleton className="h-5 w-16" /></div>
      <div className="divide-y">
        {[0, 1].map((key) => <div key={key} className="flex justify-between gap-4 px-6 py-4"><div className="flex-1 space-y-2"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-16" /></div><Skeleton className="h-5 w-16" /></div>)}
        {[0, 1].map((key) => <div key={key} className="flex justify-between px-6 py-3"><Skeleton className="h-4 w-20" /><Skeleton className="h-4 w-16" /></div>)}
        <div className="flex justify-between bg-gray-50 px-6 py-4"><Skeleton className="h-5 w-14" /><Skeleton className="h-6 w-20" /></div>
      </div>
    </div>
    <div className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white" aria-hidden="true">
      <div className="border-b px-6 py-4"><Skeleton className="h-5 w-32" /></div>
      {[0, 1].map((key) => <div key={key} className="flex justify-between gap-4 border-b px-6 py-3 last:border-0"><Skeleton className="h-4 w-40 max-w-[55%]" /><Skeleton className="h-4 w-36 max-w-[40%]" /></div>)}
    </div>
    <div className="flex gap-3" aria-hidden="true"><Skeleton className="h-10 w-36 rounded-lg" /><Skeleton className="h-10 w-32 rounded-lg" /></div>
  </SkeletonStatus>;
}
