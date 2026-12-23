import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function AccountOverviewLoading() {
  return <SkeletonStatus label="Loading your account" className="space-y-8 sm:space-y-9">
    <section aria-hidden="true">
      <div className="flex flex-wrap items-end justify-between gap-4"><div className="space-y-2"><Skeleton className="h-9 w-64 max-w-full" /><Skeleton className="h-4 w-96 max-w-full" /></div><Skeleton className="h-5 w-36" /></div>
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">{[0, 1, 2].map((key) => <div key={key} className="rounded-2xl bg-white p-4 shadow-[0_6px_22px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/80 sm:p-5"><div className="flex justify-between"><Skeleton className="size-11 rounded-xl" /><Skeleton className="h-9 w-8" /></div><Skeleton className="mt-4 h-5 w-32" /><Skeleton className="mt-2 h-4 w-24" /></div>)}</div>
    </section>
    <section aria-hidden="true"><div className="mb-4 flex justify-between"><Skeleton className="h-6 w-44" /><Skeleton className="h-5 w-24" /></div><div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4"><Skeleton className="h-5 w-64" /></div><div className="space-y-4 p-6"><Skeleton className="h-5 w-40" /><Skeleton className="h-12 w-full" /><Skeleton className="h-4 w-2/3" /></div></div></section>
    <div className="grid gap-5 xl:grid-cols-2" aria-hidden="true">{[0, 1].map((key) => <section key={key} className="rounded-2xl bg-slate-50/80 p-5 shadow-[0_8px_28px_rgba(15,23,42,0.07)] sm:p-6"><div className="flex justify-between"><Skeleton className="h-6 w-40" /><Skeleton className="h-5 w-24" /></div><div className="mt-5 flex gap-4"><Skeleton className="size-14 shrink-0 rounded-full" /><div className="flex-1 space-y-3"><Skeleton className="h-5 w-48 max-w-full" /><Skeleton className="h-4 w-64 max-w-full" /><Skeleton className="mt-5 h-20 w-full" /></div></div></section>)}</div>
  </SkeletonStatus>;
}
