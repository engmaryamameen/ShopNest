type IconProps = { className?: string };

export function CreditCardIcon({ className = 'size-6' }: IconProps) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className}><rect x="2" y="4" width="20" height="16" rx="3" fill="currentColor" fillOpacity=".12"/><rect x="5.5" y="8" width="4.5" height="4.5" rx="1" fill="none"/><path d="M5.5 16.5h4m3 0H15"/><path d="M15 9a2.5 2.5 0 0 1 0 3.5m2.5-5a4.6 4.6 0 0 1 0 6.5"/></svg>;
}

export function CashIcon({ className = 'size-6' }: IconProps) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className}><path d="M6 7.5v-2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"/><rect x="2" y="7.5" width="20" height="13" rx="3" fill="currentColor" fillOpacity=".12"/><circle cx="12" cy="14" r="2.5"/><path d="M5.5 14H6m12 0h.5"/></svg>;
}

export function PickupStoreIcon({ className = 'size-6' }: IconProps) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className}><path d="m3 8.5 1.7-4.25A1.2 1.2 0 0 1 5.81 3.5h12.38a1.2 1.2 0 0 1 1.11.75L21 8.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" fill="currentColor" fillOpacity=".12" stroke="none"/><path d="M4.5 11.1V19A1.5 1.5 0 0 0 6 20.5h12a1.5 1.5 0 0 0 1.5-1.5v-7.9"/><path d="m3 8.5 1.7-4.25A1.2 1.2 0 0 1 5.81 3.5h12.38a1.2 1.2 0 0 1 1.11.75L21 8.5H3Z"/><path d="M3 8.5a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M10 20.5v-5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/></svg>;
}

export function DeliveryAddressIcon({ className = 'size-6' }: IconProps) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className}><path d="M19 9.5C19 14.5 12 21 12 21S5 14.5 5 9.5a7 7 0 0 1 14 0Z" fill="currentColor" fillOpacity=".12"/><circle cx="12" cy="9.5" r="2.5"/></svg>;
}

export function SelectedCheckIcon({ className = 'size-6' }: IconProps) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" className={className}><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m7.5 12 3 3 6-6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
