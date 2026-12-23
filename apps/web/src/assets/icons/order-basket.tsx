import type { IconProps } from './types';

/** Compact shopping basket used for order history and order navigation. */
export function OrderBasketIcon({ className, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M40 100h176l-18.5 112c-1.9 11.5-11.8 20-23.5 20H82c-11.7 0-21.6-8.5-23.5-20L40 100Z"
        fill="currentColor"
      />
      <rect x="26" y="74" width="204" height="28" rx="14" fill="currentColor" opacity=".78" />
      <path d="m100 26-32 62m88-62 32 62" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
      <path d="m84 134 7 62m37-62v62m44-62-7 62" stroke="white" strokeOpacity=".82" strokeWidth="14" strokeLinecap="round" />
    </svg>
  );
}
