'use client';

import { useEffect, useRef, useState } from 'react';
import { CartIcon } from '@/assets/icons';
import { CartHoverPreview } from '@/components/cart/cart-hover-preview';
import { FOCUS_RING } from './styles';

export function CartLink({ count, onOpen, signedIn = false }: { count: number; onOpen: () => void; signedIn?: boolean }) {
  const [preview, setPreview] = useState(false);
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (count > 0) return;
    if (timer.current) clearTimeout(timer.current);
    setPreview(false);
    setClosing(false);
  }, [count]);
  function open() { if (timer.current) clearTimeout(timer.current); setPreview(false); setClosing(false); onOpen(); }
  function hidePreview() {
    if (!preview) return;
    if (timer.current) clearTimeout(timer.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPreview(false); return; }
    setClosing(true);
    timer.current = setTimeout(() => { setPreview(false); setClosing(false); }, 180);
  }
  return <div className="relative" onPointerEnter={(event) => { if (count > 0 && event.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) { if (timer.current) clearTimeout(timer.current); setClosing(false); setPreview(true); } }} onPointerLeave={hidePreview} onKeyDown={(event) => { if (event.key === 'Escape') hidePreview(); }}>
    <button type="button" onClick={open} aria-haspopup="dialog" data-cart-preview-anchor aria-label={count > 0 ? `Cart, ${count} item${count === 1 ? '' : 's'}` : 'Cart'} className={`relative grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200/80 text-zinc-700 transition-colors hover:text-[var(--shopnest-action)] xl:border-transparent ${FOCUS_RING}`}><CartIcon className="size-5 xl:size-6" />{count > 0 && <span className="absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--shopnest-action)] px-1 text-[10px] font-extrabold text-white ring-2 ring-white">{count > 99 ? '99+' : count}</span>}</button>
    {preview && <div className={`absolute right-0 top-full z-[60] hidden pt-2 lg:block ${closing ? 'pointer-events-none motion-safe:animate-[cart-hover-out_180ms_ease-in_both]' : 'motion-safe:animate-[cart-hover-in_180ms_ease-out_both]'}`}><CartHoverPreview signedIn={signedIn} onOpen={open} /></div>}
  </div>;
}
