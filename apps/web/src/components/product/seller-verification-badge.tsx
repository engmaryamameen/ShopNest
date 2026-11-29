'use client';

import { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { ProductVerifiedIcon } from '@/components/ui/icons/product-icons';
import { useSellerVerificationTooltip } from './use-seller-verification-tooltip';

export function SellerVerificationBadge() {
  const id = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const open = hovered || focused;
  const { anchor, tooltip, position } = useSellerVerificationTooltip(open);
  return (
    <>
      <button
        ref={anchor}
        type="button"
        aria-label="Verified seller"
        aria-describedby={open ? id : undefined}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setHovered(false);
            setFocused(false);
          }
        }}
        className="inline-flex size-4 shrink-0 self-center cursor-help items-center justify-center rounded-full leading-none focus-visible:outline-none focus-visible:bg-sky-50"
      >
        <ProductVerifiedIcon />
      </button>
      {open &&
        position &&
        createPortal(
          <div
            ref={tooltip}
            id={id}
            role="tooltip"
            style={{ left: position.left, top: position.top }}
            className={`${position.host === document.body ? 'fixed' : 'absolute'} ${position.above ? '-translate-y-full' : ''} pointer-events-none z-[100] w-[220px] max-w-[calc(100vw-24px)] rounded-lg bg-slate-900 px-3 py-2 text-center text-xs font-normal leading-4 text-white shadow-lg`}
          >
            Seller details verified by ShopNest.
            <span
              aria-hidden="true"
              style={{ left: position.arrow - 4 }}
              className={`absolute size-2 rotate-45 bg-slate-900 ${position.above ? '-bottom-1' : '-top-1'}`}
            />
          </div>,
          position.host,
        )}
    </>
  );
}
