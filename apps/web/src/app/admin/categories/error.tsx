'use client';

import { AdminPageHeader } from '@/components/ui/admin-form';
import { FolderIcon } from '@/components/ui/icons/folder-icon';

export default function CategoriesError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <AdminPageHeader title="Categories" />
      <section
        role="alert"
        className="rounded-xl border border-[#e3e8ed] bg-white px-6 py-16 text-center"
      >
        <FolderIcon className="mx-auto mb-4 size-9 text-slate-400" />
        <h2 className="text-base font-semibold text-gray-900">Categories couldn’t be loaded</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={reset}
          className="shopnest-primary mt-5 min-h-10 rounded-lg px-5 text-sm font-medium"
        >
          Try again
        </button>
      </section>
    </div>
  );
}
