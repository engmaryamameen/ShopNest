export function ArrowDownRightIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" className={className}>
      <rect x="0.25" y="0.25" width="15.5" height="15.5" rx="7.75" fill="white" stroke="black" strokeWidth="0.5" />
      <path d="M5.333 6.149L5.396 10.604L9.851 10.667M5.396 10.604L10.667 5.333" transform="rotate(-90 8 8)" stroke="black" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
