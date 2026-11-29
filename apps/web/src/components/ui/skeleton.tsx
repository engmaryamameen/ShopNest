import type { ReactNode } from 'react';

/** Decorative skeleton surfaces should be wrapped in one labelled status region. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none ${className}`} />;
}

export function SkeletonStatus({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return <div role="status" aria-label={label} className={className}>{children}<span className="sr-only">{label}</span></div>;
}

export function ListSkeleton({ label, count = 3 }: { label: string; count?: number }) {
  return <SkeletonStatus label={label} className="space-y-2 p-3">{Array.from({ length: count }, (_, index) => <div key={index} className="flex items-center gap-3 rounded-lg border border-slate-100 p-3"><Skeleton className="size-9 shrink-0 rounded-lg" /><div className="flex-1 space-y-2"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-2/5" /></div></div>)}</SkeletonStatus>;
}

export function AuthFormSkeleton() {
  return <SkeletonStatus label="Loading form" className="w-full max-w-md space-y-5 py-4"><Skeleton className="h-8 w-2/3" /><Skeleton className="h-4 w-5/6" /><div className="space-y-4 pt-3">{[0, 1].map((i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-11 w-full" /></div>)}</div><Skeleton className="h-11 w-full" /><Skeleton className="mx-auto h-4 w-1/2" /></SkeletonStatus>;
}
