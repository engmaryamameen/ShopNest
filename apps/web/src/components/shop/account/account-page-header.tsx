import type { ReactNode } from 'react';

export function AccountPageHeader({ title, description, action, id, orderReference = false }: { title: string; description?: string; action?: ReactNode; id?: string; orderReference?: boolean }) {
  return <header className="mb-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-slate-100 pb-4"><div className="min-w-0"><h1 id={id} className="text-[22px] font-semibold leading-8 text-slate-900 sm:text-2xl">{title}</h1>{description && <p className={`mt-1 text-sm font-normal text-slate-600 ${orderReference ? 'leading-5' : 'leading-[22px]'}`}>{description}</p>}</div>{action && <div className="shrink-0">{action}</div>}</header>;
}
