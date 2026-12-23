import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function ProfileLoading() {
  return <SkeletonStatus label="Loading personal details" className="max-w-3xl">
    <div className="mb-8 space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-52" /><Skeleton className="h-4 w-full max-w-xl" /></div>
    <div className="mb-8 flex items-center gap-5" aria-hidden="true"><Skeleton className="size-24 shrink-0 rounded-full" /><div className="space-y-3"><Skeleton className="h-5 w-32" /><Skeleton className="h-4 w-64 max-w-full" /><Skeleton className="h-10 w-36 rounded-lg" /></div></div>
    <div className="space-y-6" aria-hidden="true">{[0, 1, 2].map((key) => <div key={key} className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-12 w-full rounded-xl" /></div>)}</div>
    <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6" aria-hidden="true"><Skeleton className="h-4 w-52" /><Skeleton className="h-11 w-36 rounded-lg" /></div>
  </SkeletonStatus>;
}
