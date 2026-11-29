import type { SelectHTMLAttributes } from 'react';
import { ChevronDownIcon } from '@/assets/icons';

/** Shared native select retains system keyboard and screen-reader behavior. */
export function Select({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={`relative inline-flex min-w-0 ${className}`}>
      <select {...props} className="h-11 w-full min-w-0 appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-9 text-sm font-medium text-slate-700 hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:opacity-50">{children}</select>
      <ChevronDownIcon aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
    </span>
  );
}
