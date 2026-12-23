import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function SecurityLoading() {
  return <SkeletonStatus label="Loading account security" className="max-w-3xl">
    <div className="mb-8 space-y-2 sm:mb-10">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
    <section className="mb-9 border-b border-slate-100 pb-8" aria-hidden="true">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="mt-2 h-5 w-full max-w-2xl" />
      <Skeleton className="mt-5 h-11 w-56 rounded-lg" />
    </section>
    <section aria-hidden="true">
      <Skeleton className="h-6 w-36" />
      <Skeleton className="mt-2 h-5 w-full max-w-2xl" />
      <Skeleton className="mt-4 h-10 w-52 rounded-lg" />
    </section>
  </SkeletonStatus>;
}
