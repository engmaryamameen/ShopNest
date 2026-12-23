'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CloseIcon } from '@/assets/icons';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import { FOCUS_RING } from '@/components/shop/nav/styles';

export function OrderDetailsModal({ children }: { children: ReactNode }) {
  const dialog = usePreviewDialog();
  const router = useRouter();
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const close = () => {
    if (closing) return;
    setClosing(true);
    timer.current = setTimeout(() => router.back(), 180);
  };

  return <dialog ref={dialog} data-shop-modal data-closing={closing || undefined} aria-label="Order details" onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(1280px,calc(100vw-24px))] overflow-hidden rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-[0_24px_80px_rgba(15,23,42,0.24)] outline-none backdrop:bg-slate-950/45">
    <div className="flex max-h-[90dvh] flex-col">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-7">
        <h2 className="text-xl font-bold">Order details</h2>
        <button type="button" autoFocus onClick={close} aria-label="Close order details" className={`grid size-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 ${FOCUS_RING}`}><CloseIcon className="size-4" /></button>
      </header>
      <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
    </div>
  </dialog>;
}
