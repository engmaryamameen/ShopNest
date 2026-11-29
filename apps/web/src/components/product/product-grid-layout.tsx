import type { ReactNode } from 'react';

/** Columns respond to this container, including sidebars and account layouts. */
export function ProductGridLayout({ children }: { children: ReactNode }) {
  return (
    <div className="@container/products min-w-0">
      <div
        data-testid="product-grid"
        className="grid grid-cols-1 items-stretch gap-3 @min-[300px]/products:grid-cols-2 @min-[640px]/products:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] @min-[900px]/products:gap-5 @min-[1000px]/products:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]"
      >
        {children}
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return <div aria-hidden="true" className="@container/card overflow-hidden rounded-xl border border-slate-200/70 bg-white p-3 pb-4">
    <div className="aspect-square animate-pulse rounded-lg bg-slate-100 motion-reduce:animate-none @min-[200px]/card:aspect-auto @min-[200px]/card:h-[180px]" />
    <div className="space-y-2 pt-3"><div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" /><div className="h-5 w-full animate-pulse rounded bg-slate-100 motion-reduce:animate-none" /><div className="h-4 w-2/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" /><div className="h-5 w-1/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" /></div>
    <div className="pt-5"><div className="h-11 animate-pulse rounded-lg bg-slate-100 motion-reduce:animate-none" /></div>
  </div>;
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return <div role="status" aria-label="Loading products"><ProductGridLayout>{Array.from({ length: count }, (_, index) => <ProductCardSkeleton key={index} />)}</ProductGridLayout><span className="sr-only">Loading products…</span></div>;
}
