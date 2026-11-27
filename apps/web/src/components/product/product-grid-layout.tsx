import type { ReactNode } from 'react';

/** Columns respond to this container, including sidebars and account layouts. */
export function ProductGridLayout({ children }: { children: ReactNode }) {
  return (
    <div className="@container/products min-w-0">
      <div
        data-testid="product-grid"
        className="grid grid-cols-1 items-stretch gap-3 @min-[300px]/products:grid-cols-2 @min-[640px]/products:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] @min-[900px]/products:gap-5 @min-[1000px]/products:grid-cols-[repeat(auto-fill,minmax(260px,1fr))]"
      >
        {children}
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading products">
      <ProductGridLayout>
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-[0_2px_8px_rgb(15_23_42/3%)] sm:rounded-[20px]"
          >
            <div className="p-3 sm:p-4">
              <div className="aspect-square animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
              <div className="mt-4 h-11 rounded bg-slate-100" />
              <div className="mt-2 h-4 w-1/2 rounded bg-slate-100" />
              <div className="mt-4 h-12 rounded-xl bg-slate-100" />
            </div>
            <div className="h-12 bg-slate-50" />
          </div>
        ))}
      </ProductGridLayout>
      <span className="sr-only">Loading products…</span>
    </div>
  );
}
