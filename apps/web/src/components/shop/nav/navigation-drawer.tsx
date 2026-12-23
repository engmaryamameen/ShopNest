'use client';

import { useRef } from 'react';
import { CloseIcon } from '@/assets/icons';
import { BrandLogo } from './brand-logo';
import { useBodyScrollLock } from './use-body-scroll-lock';
import { useFocusTrap } from './use-focus-trap';
import { useEscapeKey } from './use-escape-key';
import { FOCUS_RING } from './styles';
import type { HeaderCategory } from './types';
import { MobileCategoryTree } from './mobile-category-tree';

interface NavigationDrawerProps {
  id: string;
  open: boolean;
  onClose: () => void;
  categories: HeaderCategory[];
}

/**
 * Shared slide-out navigation for every viewport. Stays mounted at all times
 * so both transitions animate smoothly. Closed layers ignore pointer events
 * immediately and become hidden after the exit transition; `inert` also
 * keeps their controls out of the tab order.
 */
export function NavigationDrawer({ id, open, onClose, categories }: NavigationDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(open);
  useFocusTrap(open, panelRef, id);
  useEscapeKey(open, onClose);

  return (
    <div
      className={`fixed inset-0 z-50 transition-[visibility] duration-0 ${open ? 'visible' : 'invisible pointer-events-none delay-300 motion-reduce:delay-0'}`}
      inert={!open}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`absolute inset-0 bg-ink-900/55 transition-opacity duration-300 motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}
      />

      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label="ShopNest menu"
        className={`absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-zinc-100 px-4 py-3.5">
          <BrandLogo onClick={onClose} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`grid h-9 w-9 place-items-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 ${FOCUS_RING}`}
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Store navigation" className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <MobileCategoryTree categories={categories} onChoose={onClose} />
        </nav>
      </div>
    </div>
  );
}
