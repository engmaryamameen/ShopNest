import type { IconProps } from '@/assets/icons';

export function GripIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 16 20" fill="currentColor" aria-hidden="true" {...props}>
      <circle cx="5" cy="4" r="1.1" />
      <circle cx="11" cy="4" r="1.1" />
      <circle cx="5" cy="10" r="1.1" />
      <circle cx="11" cy="10" r="1.1" />
      <circle cx="5" cy="16" r="1.1" />
      <circle cx="11" cy="16" r="1.1" />
    </svg>
  );
}
