'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { ConfirmationOptions } from './confirmation-provider';

export function ConfirmationDialog({
  options,
  onDecision,
}: {
  options: ConfirmationOptions;
  onDecision: (accepted: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const decision = useRef(false);
  const [closing, setClosing] = useState(false);
  const titleId = useId(),
    descriptionId = useId();

  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    element?.showModal();
    cancel.current?.focus();
    const root = document.documentElement;
    const overflow = root.style.overflow;
    const gutter = root.style.scrollbarGutter;
    root.style.overflow = 'hidden';
    root.style.scrollbarGutter = 'stable';
    return () => {
      element?.close();
      root.style.overflow = overflow;
      root.style.scrollbarGutter = gutter;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!closing) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => onDecision(decision.current), reduced ? 0 : 160);
    return () => window.clearTimeout(timer);
  }, [closing, onDecision]);

  function choose(accepted: boolean) {
    if (closing) return;
    decision.current = accepted;
    setClosing(true);
  }
  return (
    <dialog
      ref={dialog}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        choose(false);
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget && !event.currentTarget.open && !closing)
          onDecision(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) choose(false);
      }}
      className={`fixed inset-0 m-auto w-[calc(100%_-_32px)] max-w-[440px] overflow-visible rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-[0_24px_80px_rgb(15_23_42/20%)] backdrop:bg-slate-900/35 backdrop:backdrop-blur-[2px] motion-reduce:animate-none ${closing ? 'animate-[range-dialog-out_160ms_ease-in_both]' : 'animate-[range-dialog-in_180ms_ease-out_both]'}`}
    >
      <div className="p-6 sm:p-7">
        <h2 id={titleId} className="pr-6 text-xl font-semibold leading-7 tracking-tight">
          {options.title}
        </h2>
        <p id={descriptionId} className="mt-2 text-sm leading-6 text-slate-500">
          {options.description}
        </p>
        {options.subject && (
          <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2.5 text-sm font-medium leading-5 [overflow-wrap:anywhere]">
            {options.subject}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            ref={cancel}
            type="button"
            disabled={closing}
            onClick={() => choose(false)}
            className="min-h-11 rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:opacity-60"
          >
            {options.cancelLabel ?? 'Cancel'}
          </button>
          <button
            type="button"
            disabled={closing}
            onClick={() => choose(true)}
            className={`min-h-11 rounded-lg px-5 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${options.tone === 'danger' ? 'bg-red-600 hover:bg-red-700 focus-visible:outline-red-600' : 'bg-[var(--shopnest-action)] hover:bg-[#006a9b] focus-visible:outline-[var(--shopnest-action)]'}`}
          >
            {options.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
