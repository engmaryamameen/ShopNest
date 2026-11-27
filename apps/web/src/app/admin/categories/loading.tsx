import { AdminPageHeader } from '@/components/ui/admin-form';

export default function CategoriesLoading() {
  return (
    <div className="mx-auto w-full max-w-[1440px]" role="status" aria-label="Loading categories">
      <AdminPageHeader
        title="Categories"
        description="Build and organize your storefront collections."
      />
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <div className="mb-4 h-9 max-w-[400px] rounded-md bg-slate-100" />
        <div className="grid min-h-[520px] rounded-xl border border-slate-200 bg-white lg:grid-cols-[288px_minmax(0,1fr)]">
          <div className="hidden space-y-3 border-r border-slate-100 p-5 lg:block">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-12 rounded-lg bg-slate-50" />
            ))}
          </div>
          <div className="space-y-5 p-6">
            <div className="mb-8 h-16 w-56 rounded-lg bg-slate-50" />
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-12 rounded-lg bg-slate-50" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
