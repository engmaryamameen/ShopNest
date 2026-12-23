import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function AddressesLoading() {
  return <SkeletonStatus label="Loading saved addresses">
    <div className="mb-8 space-y-2"><Skeleton className="h-9 w-44" /><Skeleton className="h-4 w-72 max-w-full" /></div>
    <div className="mb-5 flex justify-end" aria-hidden="true"><Skeleton className="h-11 w-40 rounded-lg" /></div>
    <div className="grid gap-4 sm:grid-cols-2" aria-hidden="true">{[0, 1].map((key) => <div key={key} className="rounded-xl border border-slate-200 p-5"><Skeleton className="h-5 w-36" /><Skeleton className="mt-4 h-4 w-full" /><Skeleton className="mt-2 h-4 w-3/4" /><div className="mt-6 flex gap-3"><Skeleton className="h-9 w-20 rounded-lg" /><Skeleton className="h-9 w-20 rounded-lg" /></div></div>)}</div>
  </SkeletonStatus>;
}
