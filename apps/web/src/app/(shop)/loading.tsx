import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function StorefrontLoading() {
  return <SkeletonStatus label="Loading page" className="mx-auto max-w-6xl space-y-8 py-2"><div className="space-y-3"><Skeleton className="h-4 w-28" /><Skeleton className="h-9 w-56" /><Skeleton className="h-4 w-72 max-w-full" /></div><div className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="space-y-4 rounded-xl border border-slate-100 p-5"><Skeleton className="h-36 w-full" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>)}</div></SkeletonStatus>;
}
