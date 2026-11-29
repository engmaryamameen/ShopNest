'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format-price';
import type { CheckoutFulfillment, CartFulfillmentGroup } from '@/lib/api-types';
import { PickupLocationDialog } from './pickup-location-dialog';

type Location = { postalCode?: string; latitude?: number; longitude?: number };

export function FulfillmentAvailability({ cartVersion, initialPostalCode = '', hasDeliveryAddress = false, onRequestDeliveryAddress, onChange }: { cartVersion: string; initialPostalCode?: string; hasDeliveryAddress?: boolean; onRequestDeliveryAddress?: () => void; onChange?: (selection: { fulfillment: CheckoutFulfillment; feeCents: number } | null) => void }) {
  const [postalCode, setPostalCode] = useState(initialPostalCode);
  const [location, setLocation] = useState<Location | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [pickupTimes, setPickupTimes] = useState<Record<string, string>>({});
  const [pickupGroup, setPickupGroup] = useState<CartFulfillmentGroup | null>(null);
  const [pickupSearchOpen, setPickupSearchOpen] = useState(false);
  const [receiveMethod, setReceiveMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const quote = useQuery({ queryKey: ['cart-fulfillment', cartVersion, location], queryFn: () => api.getCartFulfillment(location!), enabled: location !== null, retry: false });

  useEffect(() => {
    if (initialPostalCode.trim()) {
      setPostalCode(initialPostalCode.trim());
      setLocation({ postalCode: initialPostalCode.trim() });
    }
  }, [initialPostalCode]);

  useEffect(() => {
    if (!onChange) return;
    if (!location || !quote.isSuccess || quote.isFetching || !quote.data.length) { onChange(null); return; }
    const selections: CheckoutFulfillment['selections'] = [];
    let feeCents = 0;
    for (const group of quote.data) {
      const value = selected[group.vendorId];
      if (group.unavailableOfferIds.length) { onChange(null); return; }
      if (value === 'DELIVERY' && group.delivery && location.postalCode) { feeCents += group.delivery.feeCents; selections.push({ vendorId: group.vendorId, method: 'DELIVERY' }); }
      else if (value?.startsWith('PICKUP:') && group.pickupLocations.some(point => point.id === value.slice(7))) selections.push({ vendorId: group.vendorId, method: 'PICKUP', pickupLocationId: value.slice(7), pickupTime: pickupTimes[group.vendorId] });
      else { onChange(null); return; }
    }
    onChange({ fulfillment: { postalCode: location.postalCode, selections }, feeCents });
  }, [location, onChange, pickupTimes, quote.data, quote.isFetching, quote.isSuccess, selected]);

  function detect() {
    setLocationError('');
    if (!navigator.geolocation) { setLocationError('Location is unavailable. Enter a postal code instead.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(position => {
      setSelected({});
      setLocation({ postalCode: postalCode.trim() || undefined, latitude: position.coords.latitude, longitude: position.coords.longitude });
      setLocating(false);
    }, () => { setLocating(false); setLocationError('We could not use your location. Enter a postal code instead.'); }, { timeout: 10000, maximumAge: 60000 });
  }

  return <section aria-labelledby="availability-title" className="rounded-2xl bg-slate-50/80 p-5 sm:p-6">
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-[var(--shopnest-action)] ring-1 ring-slate-200">2</span>
      <div>
        <h2 id="availability-title" className="text-lg font-bold tracking-tight">Delivery or pickup</h2>
        <p className="mt-1 text-sm leading-5 text-slate-600">Choose where you want to receive your order.</p>
      </div>
    </div>
    <div className="relative mt-5 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
      <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-[var(--shopnest-action)] shadow-sm transition-transform duration-300 ease-out ${receiveMethod === 'PICKUP' ? 'translate-x-full' : 'translate-x-0'}`} />
      <button type="button" aria-pressed={receiveMethod === 'DELIVERY'} onClick={() => { setReceiveMethod('DELIVERY'); setPickupSearchOpen(false); setSelected({}); setPickupTimes({}); onChange?.(null); onRequestDeliveryAddress?.(); }} className={`relative z-10 flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 ${receiveMethod === 'DELIVERY' ? 'text-white' : 'text-slate-700 hover:text-[var(--shopnest-action)]'}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Z" /><circle cx="12" cy="9" r="2.2" /></svg>
        {hasDeliveryAddress ? 'Change delivery address' : 'Add delivery address'}
      </button>
      <button type="button" aria-pressed={receiveMethod === 'PICKUP'} aria-expanded={pickupSearchOpen} onClick={() => { if (receiveMethod !== 'PICKUP') { setSelected({}); setPickupTimes({}); onChange?.(null); } setReceiveMethod('PICKUP'); setPickupSearchOpen(true); }} className={`relative z-10 flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 ${receiveMethod === 'PICKUP' ? 'text-white' : 'text-slate-700 hover:text-[var(--shopnest-action)]'}`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10h16v9H4z" /><path d="m3 10 2-5h14l2 5M8 19v-5h4v5" /></svg>
        Find pickup nearby
      </button>
    </div>
    <div className={`grid transition-[grid-template-rows] duration-200 ease-out ${pickupSearchOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><div className="min-h-0 overflow-hidden">
      <form onSubmit={event => { event.preventDefault(); setSelected({}); setPickupTimes({}); setLocationError(''); setLocation({ postalCode: postalCode.trim() || undefined }); }} className="mt-4 grid items-end gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200/80 sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="min-w-0 text-sm font-semibold">Find pickup locations near<input value={postalCode} onChange={event => { const next = event.target.value; setPostalCode(next); if (location?.postalCode !== next.trim()) { setLocation(null); setSelected({}); setPickupTimes({}); onChange?.(null); } }} maxLength={20} placeholder="Address or postal code" className="mt-2 block h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base font-normal outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-[#667085] focus-visible:ring-2 focus-visible:ring-[#667085]/20" /></label>
        <div className="flex gap-2">
          <button type="submit" disabled={!postalCode.trim()} className="min-h-12 rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50">Search</button>
          <button type="button" onClick={detect} disabled={locating} className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-[var(--shopnest-action)] hover:text-[var(--shopnest-action)] disabled:opacity-50">{locating ? 'Locating…' : 'Use location'}</button>
        </div>
      </form>
    </div></div>
    {locationError && <p role="alert" className="mt-3 text-sm text-red-700">{locationError}</p>}
    {quote.isFetching && location && <p role="status" className="mt-4 text-sm text-slate-600">Checking availability…</p>}
    {quote.isError && <div role="alert" className="mt-4 text-sm text-red-700">Availability could not be loaded. <button type="button" className="font-semibold underline" onClick={() => void quote.refetch()}>Try again</button></div>}
    {quote.isSuccess && !quote.isFetching && <div className="mt-5 space-y-4 border-t border-slate-200/70 pt-5">{quote.data.length === 0 ? <div className="py-3 text-center"><strong className="text-sm text-slate-800">No fulfillment options found</strong><p className="mt-1 text-xs leading-5 text-slate-500">Try a nearby postal code or use your current location.</p></div> : quote.data.map(group => {
      const chosen = group.pickupLocations.find(point => selected[group.vendorId] === `PICKUP:${point.id}`);
      const deliverySelected = selected[group.vendorId] === 'DELIVERY';
      const noOptions = receiveMethod === 'DELIVERY' ? !group.delivery : group.pickupLocations.length === 0;
      return <fieldset key={group.vendorId} className="text-sm"><legend className="font-bold text-slate-900">Sold by {group.vendorName}</legend>{group.unavailableOfferIds.length ? <p className="mt-2 text-red-700">Some items are no longer available in the requested quantity. Review your cart.</p> : noOptions ? <div className="mt-3 flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200/80"><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500"><svg viewBox="0 0 24 24" fill="none" className="size-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Z" /><circle cx="12" cy="9" r="2.2" /></svg></span><span><strong className="text-slate-800">Not available in this area</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Try another postal code or use your location to find the nearest available option.</span></span></div> : <div className="mt-3 grid gap-3">
        {receiveMethod === 'DELIVERY' && group.delivery && <button type="button" aria-pressed={deliverySelected} onClick={() => setSelected(current => ({ ...current, [group.vendorId]: 'DELIVERY' }))} className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#667085] ${deliverySelected ? 'border-[var(--shopnest-action)] bg-sky-50/60' : 'border-slate-200 bg-white hover:border-slate-400'}`}><span className="flex items-center justify-between gap-3"><strong>Delivery</strong><span className="font-semibold text-[var(--shopnest-action)]">{formatPrice(group.delivery.feeCents)}</span></span><span className="mt-2 block text-xs leading-5 text-slate-500">Send to your selected address in {location?.postalCode}.</span></button>}
        {receiveMethod === 'PICKUP' && group.pickupLocations.length > 0 && <button type="button" aria-pressed={Boolean(chosen)} onClick={() => setPickupGroup(group)} className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#667085] ${chosen ? 'border-[var(--shopnest-action)] bg-sky-50/60' : 'border-slate-200 bg-white hover:border-slate-400'}`}><span className="flex items-center justify-between gap-3"><strong>Store pickup</strong><span className="font-semibold text-emerald-700">Free</span></span>{chosen ? <span className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2"><span className="flex items-center gap-2"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4 text-[var(--shopnest-action)]"><path d="M4 10h16v9H4z" /><path d="m3 10 2-5h14l2 5" /></svg><span><span className="block text-[11px] text-slate-500">Pickup location</span><strong className="text-slate-800">{chosen.name}</strong></span></span><span className="flex items-center gap-2"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4 text-[var(--shopnest-action)]"><circle cx="12" cy="12" r="8" /><path d="M12 8v5l3 2" /></svg><span><span className="block text-[11px] text-slate-500">Pickup time</span><strong className="text-slate-800">{pickupTimes[group.vendorId]}</strong></span></span></span> : <span className="mt-2 block text-xs leading-5 text-slate-500">Choose from {group.pickupLocations.length} nearby {group.pickupLocations.length === 1 ? 'location' : 'locations'} and select a pickup time.</span>}</button>}
      </div>}</fieldset>;
    })}</div>}
    {pickupGroup && <PickupLocationDialog group={pickupGroup} selectedId={selected[pickupGroup.vendorId]?.startsWith('PICKUP:') ? selected[pickupGroup.vendorId].slice(7) : undefined} selectedTime={pickupTimes[pickupGroup.vendorId]} onSelect={(id, time) => { setSelected(current => ({ ...current, [pickupGroup.vendorId]: `PICKUP:${id}` })); setPickupTimes(current => ({ ...current, [pickupGroup.vendorId]: time })); }} onClose={() => setPickupGroup(null)} />}
  </section>;
}
