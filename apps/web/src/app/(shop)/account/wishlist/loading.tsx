import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

function WishlistProductSkeleton() {
  return <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
    <Skeleton className="aspect-square w-full rounded-xl" />
    <Skeleton className="mt-4 h-4 w-32" />
    <Skeleton className="mt-3 h-5 w-full" />
    <Skeleton className="mt-2 h-4 w-2/3" />
    <Skeleton className="mt-6 h-6 w-24" />
    <Skeleton className="mt-5 h-9 w-36 rounded-lg" />
  </div>;
}

export default function WishlistLoading() {
  return <SkeletonStatus label="Loading wishlist">
    <div className="mb-8 space-y-2"><Skeleton className="h-9 w-40" /><Skeleton className="h-4 w-64 max-w-full" /></div>
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"><WishlistProductSkeleton /><WishlistProductSkeleton /></div>
  </SkeletonStatus>;
}
