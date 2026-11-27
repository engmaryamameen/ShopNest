import type { IconProps } from '@/assets/icons';

export function CategoryVisibleIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M2.5 12s3.2-7 9.5-7 9.5 7 9.5 7-3.2 7-9.5 7-9.5-7-9.5-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
export function CategoryHiddenIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m3 3 18 18M10.5 5.1 12 5c6.3 0 9.5 7 9.5 7a19 19 0 0 1-3.1 4.1M6.2 6.2A19.3 19.3 0 0 0 2.5 12s3.2 7 9.5 7a10.7 10.7 0 0 0 5.4-1.5M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}
