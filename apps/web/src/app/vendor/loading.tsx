import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function VendorLoading() {
  return <SkeletonStatus label="Loading vendor dashboard" className="space-y-6"><div className="space-y-2"><Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-72 max-w-full" /></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="space-y-4 rounded-xl border border-slate-100 p-5"><Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-16" /><Skeleton className="h-4 w-2/3" /></div>)}</div><div className="space-y-4 rounded-xl border border-slate-100 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div></SkeletonStatus>;
}
