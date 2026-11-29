'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { usePreviewDialog } from './use-preview-dialog';

export function ProductShareDialog({ name, imageUrl, url, onClose }: {
  name: string;
  imageUrl: string | null;
  url: string;
  onClose: () => void;
}) {
  const dialog = usePreviewDialog();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  function requestClose() {
    if (closing) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onClose(); return; }
    setClosing(true);
    closeTimer.current = setTimeout(onClose, 180);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopied(false);
      setCopyError(true);
    }
  }

  return <dialog ref={dialog} aria-labelledby="share-product-heading" aria-modal="true" data-closing={closing || undefined}
    onCancel={event => { event.preventDefault(); requestClose(); }}
    onClick={event => { if (event.target === event.currentTarget) requestClose(); }}
    onAnimationEnd={event => { if (event.target === event.currentTarget && closing) { if (closeTimer.current) clearTimeout(closeTimer.current); onClose(); } }}
    className={`fixed inset-0 m-auto w-[calc(100%_-_32px)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 ${closing ? 'motion-safe:animate-[range-dialog-out_180ms_ease-in_both]' : 'motion-safe:animate-[range-dialog-in_180ms_ease-out_both]'}`}>
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
      <h2 id="share-product-heading" className="font-[family-name:var(--font-jakarta)] text-lg font-bold">Share this product</h2>
      <button type="button" onClick={requestClose} aria-label="Close share dialog" className="grid size-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
    </div>
    <div className="p-5">
      <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-white">{imageUrl && <Image src={imageUrl} alt="" fill sizes="80px" className="object-contain p-1" unoptimized={!isFirstPartyImageUrl(imageUrl)} />}</span>
        <p className="line-clamp-3 min-w-0 text-sm font-semibold leading-5">{name}</p>
      </div>
      <label htmlFor="product-share-url" className="mt-5 block text-sm font-semibold">Product link</label>
      <div className="mt-2 flex min-w-0 gap-2">
        <input id="product-share-url" type="text" readOnly value={url} onFocus={event => event.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]" />
        <button type="button" onClick={() => void copyLink()} className="min-h-11 shrink-0 rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white transition-colors hover:bg-[#006a9b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">{copied ? 'Copied!' : 'Copy link'}</button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-xs text-slate-500">{copied ? 'Link copied to clipboard.' : copyError ? 'Copy failed. Select the link above and copy it manually.' : 'Anyone with this link can view the product.'}</p>
    </div>
  </dialog>;
}
