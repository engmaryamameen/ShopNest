'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format-price';
import type { CheckoutFulfillment, CartFulfillmentGroup } from '@/lib/api-types';
import { PickupLocationDialog } from './pickup-location-dialog';

type Location = { postalCode?: string; latitude?: number; longitude?: number };

export function FulfillmentAvailability({ cartVersion, initialPostalCode = '', onChange }: { cartVersion: string; initialPostalCode?: string; onChange?: (selection: { fulfillment: CheckoutFulfillment; feeCents: number } | null) => void }) {
  const [postalCode, setPostalCode] = useState(initialPostalCode);
  const [location, setLocation] = useState<Location | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [pickupGroup, setPickupGroup] = useState<CartFulfillmentGroup | null>(null);
  const quote = useQuery({ queryKey: ['cart-fulfillment', cartVersion, location], queryFn: () => api.getCartFulfillment(location!), enabled: location !== null, retry: false });

  useEffect(() => {
    if (!onChange) return;
    if (!location || !quote.isSuccess || quote.isFetching || !quote.data.length) { onChange(null); return; }
    const selections: CheckoutFulfillment['selections'] = [];
    let feeCents = 0;
    for (const group of quote.data) {
      const value = selected[group.vendorId];
      if (group.unavailableOfferIds.length) { onChange(null); return; }
      if (value === 'DELIVERY' && group.delivery && location.postalCode) { feeCents += group.delivery.feeCents; selections.push({ vendorId: group.vendorId, method: 'DELIVERY' }); }
      else if (value?.startsWith('PICKUP:') && group.pickupLocations.some(point => point.id === value.slice(7))) selections.push({ vendorId: group.vendorId, method: 'PICKUP', pickupLocationId: value.slice(7) });
      else { onChange(null); return; }
    }
    onChange({ fulfillment: { postalCode: location.postalCode, selections }, feeCents });
  }, [location, onChange, quote.data, quote.isFetching, quote.isSuccess, selected]);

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
        <p className="mt-1 text-sm leading-5 text-slate-600">Check your area, then choose how to receive each seller’s items.</p>
      </div>
    </div>
    <form onSubmit={event => { event.preventDefault(); setSelected({}); setLocationError(''); setLocation({ postalCode: postalCode.trim() || undefined }); }} className="mt-5 grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      <label className="min-w-0 text-sm font-semibold">Postal code<input value={postalCode} onChange={event => setPostalCode(event.target.value)} maxLength={20} placeholder="Enter postal code" className="mt-2 block h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base font-normal outline-none transition-[border-color,box-shadow] hover:border-slate-400 focus-visible:border-[var(--shopnest-action)] focus-visible:ring-2 focus-visible:ring-sky-100" /></label>
      <div className="flex gap-2">
        <button type="submit" disabled={!postalCode.trim()} className="min-h-12 rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50">Check area</button>
        <button type="button" onClick={detect} disabled={locating} className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-[var(--shopnest-action)] hover:text-[var(--shopnest-action)] disabled:opacity-50">{locating ? 'Locating…' : 'Use location'}</button>
      </div>
    </form>
    {locationError && <p role="alert" className="mt-3 text-sm text-red-700">{locationError}</p>}
    {quote.isFetching && location && <p role="status" className="mt-4 text-sm text-slate-600">Checking availability…</p>}
    {quote.isError && <div role="alert" className="mt-4 text-sm text-red-700">Availability could not be loaded. <button type="button" className="font-semibold underline" onClick={() => void quote.refetch()}>Try again</button></div>}
    {quote.isSuccess && !quote.isFetching && <div className="mt-5 divide-y divide-slate-200/70 border-t border-slate-200/70">{quote.data.map(group => {
      const chosen = group.pickupLocations.find(point => selected[group.vendorId] === `PICKUP:${point.id}`);
      return <fieldset key={group.vendorId} className="py-4 text-sm"><legend className="font-bold">{group.vendorName}</legend>{group.unavailableOfferIds.length ? <p className="mt-2 text-red-700">Some items are no longer available in the requested quantity. Review your cart.</p> : <>{group.delivery ? <label className="mt-2 flex items-center gap-2"><input type="radio" name={`fulfillment-${group.vendorId}`} checked={selected[group.vendorId] === 'DELIVERY'} onChange={() => setSelected(s => ({ ...s, [group.vendorId]: 'DELIVERY' }))} /> Delivery: {formatPrice(group.delivery.feeCents)}</label> : <p className="mt-2 text-slate-600">{location?.postalCode ? 'Delivery is not available for this postal code.' : 'Enter a postal code to check delivery.'}</p>}{group.pickupLocations.length ? <div className="mt-3 rounded-lg bg-slate-50 p-3">{chosen && <p className="mb-2 text-slate-700">Pickup: <strong>{chosen.name}</strong> · {chosen.address}</p>}<button type="button" onClick={() => setPickupGroup(group)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 font-semibold text-sky-700 hover:border-sky-700">{chosen ? 'Change pickup location' : 'Choose pickup location'}</button></div> : <p className="mt-2 text-slate-600">No pickup location is available for these items.</p>}</>}</fieldset>;
    })}</div>}
    {pickupGroup && <PickupLocationDialog group={pickupGroup} selectedId={selected[pickupGroup.vendorId]?.startsWith('PICKUP:') ? selected[pickupGroup.vendorId].slice(7) : undefined} onSelect={id => setSelected(s => ({ ...s, [pickupGroup.vendorId]: `PICKUP:${id}` }))} onClose={() => setPickupGroup(null)} />}
  </section>;
}
