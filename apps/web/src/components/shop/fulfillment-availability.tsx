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

  return <section aria-labelledby="availability-title" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
    <h2 id="availability-title" className="text-lg font-bold">Delivery and pickup availability</h2>
    <p className="mt-2 text-sm leading-6 text-slate-600">Choose a delivery or pickup option for each seller. Availability is checked again when you place your order.</p>
    <form onSubmit={event => { event.preventDefault(); setSelected({}); setLocationError(''); setLocation({ postalCode: postalCode.trim() || undefined }); }} className="mt-4 flex flex-wrap items-end gap-2">
      <label className="min-w-40 flex-1 text-sm font-semibold">Postal code<input value={postalCode} onChange={event => setPostalCode(event.target.value)} maxLength={20} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100" /></label>
      <button type="submit" disabled={!postalCode.trim()} className="min-h-11 rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white disabled:opacity-50">Check availability</button>
      <button type="button" onClick={detect} disabled={locating} className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 disabled:opacity-50">{locating ? 'Locating…' : 'Use my location'}</button>
    </form>
    {locationError && <p role="alert" className="mt-3 text-sm text-red-700">{locationError}</p>}
    {quote.isFetching && location && <p role="status" className="mt-4 text-sm text-slate-600">Checking availability…</p>}
    {quote.isError && <div role="alert" className="mt-4 text-sm text-red-700">Availability could not be loaded. <button type="button" className="font-semibold underline" onClick={() => void quote.refetch()}>Try again</button></div>}
    {quote.isSuccess && !quote.isFetching && <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100">{quote.data.map(group => {
      const chosen = group.pickupLocations.find(point => selected[group.vendorId] === `PICKUP:${point.id}`);
      return <fieldset key={group.vendorId} className="py-4 text-sm"><legend className="font-bold">{group.vendorName}</legend>{group.unavailableOfferIds.length ? <p className="mt-2 text-red-700">Some items are no longer available in the requested quantity. Review your cart.</p> : <>{group.delivery ? <label className="mt-2 flex items-center gap-2"><input type="radio" name={`fulfillment-${group.vendorId}`} checked={selected[group.vendorId] === 'DELIVERY'} onChange={() => setSelected(s => ({ ...s, [group.vendorId]: 'DELIVERY' }))} /> Delivery: {formatPrice(group.delivery.feeCents)}</label> : <p className="mt-2 text-slate-600">{location?.postalCode ? 'Delivery is not available for this postal code.' : 'Enter a postal code to check delivery.'}</p>}{group.pickupLocations.length ? <div className="mt-3 rounded-lg bg-slate-50 p-3">{chosen && <p className="mb-2 text-slate-700">Pickup: <strong>{chosen.name}</strong> · {chosen.address}</p>}<button type="button" onClick={() => setPickupGroup(group)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 font-semibold text-sky-700 hover:border-sky-700">{chosen ? 'Change pickup location' : 'Choose pickup location'}</button></div> : <p className="mt-2 text-slate-600">No pickup location is available for these items.</p>}</>}</fieldset>;
    })}</div>}
    {pickupGroup && <PickupLocationDialog group={pickupGroup} selectedId={selected[pickupGroup.vendorId]?.startsWith('PICKUP:') ? selected[pickupGroup.vendorId].slice(7) : undefined} onSelect={id => setSelected(s => ({ ...s, [pickupGroup.vendorId]: `PICKUP:${id}` }))} onClose={() => setPickupGroup(null)} />}
  </section>;
}
