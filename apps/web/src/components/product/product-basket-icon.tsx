export function ProductBasketIcon({ className = 'size-7' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 256 256" fill="none" className={className}>
    <path d="M40 100H216L197.5 212C195.6 223.5 185.7 232 174 232H82C70.3 232 60.4 223.5 58.5 212L40 100Z" fill="currentColor" />
    <rect x="26" y="74" width="204" height="28" rx="14" fill="#65b7df" />
    <path d="M100 26L68 88M156 26L188 88" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
    <path d="M84 134L91 196M128 134V196M172 134L165 196" stroke="#65b7df" strokeWidth="14" strokeLinecap="round" />
  </svg>;
}
