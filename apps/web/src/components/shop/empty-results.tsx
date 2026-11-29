'use client';

import Image from 'next/image';
import emptyFilterRobot from '@/assets/svg/empty-filter-robot.svg';

export function EmptyResults({ title = 'We couldn’t find a match', description, actionLabel, onAction }: { title?: string; description: string; actionLabel?: string; onAction?: () => void }) {
  return <div role="status" className="flex min-h-[320px] flex-col items-center justify-center px-6 py-12 text-center sm:min-h-[380px]">
    <Image src={emptyFilterRobot} alt="" unoptimized className="h-auto w-48 sm:w-56" />
    <h2 className="mt-5 text-xl font-bold text-slate-800 sm:text-2xl">{title}</h2>
    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500 sm:text-base">{description}</p>
    {actionLabel && onAction && <button type="button" onClick={onAction} className="mt-6 min-h-11 rounded-lg bg-[var(--shopnest-action)] px-6 text-sm font-bold text-white transition-colors hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">{actionLabel}</button>}
  </div>;
}
