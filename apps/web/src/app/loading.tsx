import { ProductGridSkeleton } from '@/components/product/product-grid-layout';
import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';

export default function Loading() {
  return <SkeletonStatus label="Loading ShopNest" className="mx-auto max-w-[1440px] space-y-8 px-4 py-6 sm:px-6 lg:px-8"><div className="flex items-center gap-5 border-b border-slate-100 pb-5"><Skeleton className="h-10 w-32" /><Skeleton className="hidden h-10 max-w-lg flex-1 sm:block" /><Skeleton className="ml-auto size-10 rounded-full" /></div><Skeleton className="h-48 w-full rounded-2xl sm:h-72" /><Skeleton className="h-7 w-52" /><ProductGridSkeleton count={4} /></SkeletonStatus>;
}
