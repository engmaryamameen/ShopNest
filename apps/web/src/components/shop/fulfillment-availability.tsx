'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { CheckoutFulfillment, CartFulfillmentGroup } from '@/lib/api-types';
import { PickupLocationDialog } from './pickup-location-dialog';
import { DeliveryAddressIcon, PickupStoreIcon } from './checkout-icons';

type Location = { postalCode?: string; latitude?: number; longitude?: number };

export function FulfillmentAvailability({ cartVersion, initialPostalCode = '', hasDeliveryAddress = false, deliveryAddressCount = 0, selectedDeliveryAddress, onRequestDeliveryAddress, onChange }: { cartVersion: string; initialPostalCode?: string; hasDeliveryAddress?: boolean; deliveryAddressCount?: number; selectedDeliveryAddress?: string; onRequestDeliveryAddress?: () => void; onChange?: (selection: { fulfillment: CheckoutFulfillment; feeCents: number } | null) => void }) {
  const [postalCode, setPostalCode] = useState(initialPostalCode);
  const [location, setLocation] = useState<Location | null>(null);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [savedPickupIds, setSavedPickupIds] = useState<Record<string, string>>({});
  const [pickupTimes, setPickupTimes] = useState<Record<string, string>>({});
  const [pickupGroup, setPickupGroup] = useState<CartFulfillmentGroup | null>(null);
  const [pickupDialogRequested, setPickupDialogRequested] = useState(false);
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

  useEffect(() => {
    if (receiveMethod !== 'DELIVERY' || !hasDeliveryAddress || !quote.isSuccess || quote.isFetching) return;
    setSelected(current => {
      const next = Object.fromEntries(quote.data.map(group => [group.vendorId, 'DELIVERY']));
      const unchanged = Object.keys(next).length === Object.keys(current).length && Object.entries(next).every(([key, value]) => current[key] === value);
      return unchanged ? current : next;
    });
  }, [hasDeliveryAddress, quote.data, quote.isFetching, quote.isSuccess, receiveMethod]);

  useEffect(() => {
    if (receiveMethod !== 'PICKUP' || !quote.isSuccess || quote.isFetching) return;
    setSelected(current => {
      const next = { ...current };
      for (const group of quote.data) {
        const id = savedPickupIds[group.vendorId];
        if (id && group.pickupLocations.some(point => point.id === id) && pickupTimes[group.vendorId]) next[group.vendorId] = `PICKUP:${id}`;
      }
      return next;
    });
  }, [pickupTimes, quote.data, quote.isFetching, quote.isSuccess, receiveMethod, savedPickupIds]);

  useEffect(() => {
    if (!pickupDialogRequested || !quote.isSuccess || quote.isFetching || pickupGroup) return;
    const existing = quote.data.find(group => {
      const id = savedPickupIds[group.vendorId];
      return Boolean(id && pickupTimes[group.vendorId] && group.pickupLocations.some(point => point.id === id));
    });
    if (existing) {
      const id = savedPickupIds[existing.vendorId]!;
      setSelected(current => ({ ...current, [existing.vendorId]: `PICKUP:${id}` }));
      setPickupDialogRequested(false);
      return;
    }
    const group = quote.data.find(item => item.pickupLocations.length > 0);
    if (group) {
      setPickupGroup(group);
      setPickupDialogRequested(false);
    }
  }, [pickupDialogRequested, pickupGroup, pickupTimes, quote.data, quote.isFetching, quote.isSuccess, savedPickupIds]);

  function requestPickupLocations() {
    setReceiveMethod('PICKUP');
    // Keep a previously committed pickup selection when the customer toggles
    // back from delivery. Only reopen the chooser when no valid pickup exists.
    const hasSavedPickup = (quote.data ?? []).some(group => {
      const id = savedPickupIds[group.vendorId];
      return id && group.pickupLocations.some(point => point.id === id) && Boolean(pickupTimes[group.vendorId]);
    });
    if (location && (quote.isFetching || !quote.isSuccess)) {
      setPickupDialogRequested(true);
      return;
    }
    if (hasSavedPickup) {
      setSelected(current => {
        const next = { ...current };
        for (const group of quote.data ?? []) {
          const id = savedPickupIds[group.vendorId];
          if (id && group.pickupLocations.some(point => point.id === id) && pickupTimes[group.vendorId]) next[group.vendorId] = `PICKUP:${id}`;
        }
        return next;
      });
      return;
    }
    setPickupDialogRequested(true);
    setLocation(current => current ?? { postalCode: postalCode.trim() || undefined });
    navigator.geolocation?.getCurrentPosition(
      position => setLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => undefined,
      { maximumAge: 300_000, timeout: 5_000 },
    );
  }

  return <section aria-labelledby="availability-title" className="rounded-2xl bg-slate-50/80 p-5 sm:p-6">
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-[var(--shopnest-action)] ring-1 ring-slate-200">2</span>
      <div>
        <h2 id="availability-title" className="text-lg font-bold tracking-tight">Delivery or pickup</h2>
        <p className="mt-1 text-sm leading-5 text-slate-600">Choose where you want to receive your order.</p>
      </div>
    </div>
    {receiveMethod === 'DELIVERY' && selectedDeliveryAddress && <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--shopnest-action)] bg-sky-50/55 p-4 shadow-[0_0_0_1px_rgba(2,132,199,0.04)]">
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-50 text-[var(--shopnest-action)]"><DeliveryAddressIcon className="size-5" /></span>
      <span className="min-w-0 flex-1"><strong className="block text-sm text-slate-900">Deliver to this address</strong><span className="mt-1 block text-xs leading-5 text-slate-600">{selectedDeliveryAddress}</span></span>
      <span className="flex shrink-0 items-center gap-3"><span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-bold text-[var(--shopnest-action)] ring-1 ring-sky-200"><svg aria-hidden="true" viewBox="0 0 20 20" className="size-3.5" fill="currentColor"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4l3.3 3.3 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" /></svg>Selected</span><button type="button" onClick={onRequestDeliveryAddress} className="text-xs font-bold text-[var(--shopnest-action)] transition-colors hover:text-sky-700">Edit</button></span>
    </div>}
    {receiveMethod === 'PICKUP' && quote.data?.map(group => {
      const point = group.pickupLocations.find(item => item.id === savedPickupIds[group.vendorId]);
      if (!point) return null;
      return <div key={group.vendorId} className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--shopnest-action)] bg-sky-50/55 p-4 shadow-[0_0_0_1px_rgba(2,132,199,0.04)]">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-sky-50 text-[var(--shopnest-action)]"><PickupStoreIcon className="size-5" /></span>
        <span className="min-w-0 flex-1"><strong className="block text-sm text-slate-900">Pickup at this location</strong><span className="mt-1 block text-xs leading-5 text-slate-600">{point.name} · {point.address}</span><span className="mt-1 block text-xs text-slate-600">Pickup time: {pickupTimes[group.vendorId]}</span></span>
        <span className="flex shrink-0 items-center gap-3"><span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-bold text-[var(--shopnest-action)] ring-1 ring-sky-200"><svg aria-hidden="true" viewBox="0 0 20 20" className="size-3.5" fill="currentColor"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4l3.3 3.3 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" /></svg>Selected</span><button type="button" onClick={() => setPickupGroup(group)} className="text-xs font-bold text-[var(--shopnest-action)] transition-colors hover:text-sky-700">Edit</button></span>
      </div>;
    })}
    <div className="relative mt-5 grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
      <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-[var(--shopnest-action)] shadow-sm transition-transform duration-300 ease-out ${receiveMethod === 'PICKUP' ? 'translate-x-full' : 'translate-x-0'}`} />
      <button type="button" aria-pressed={receiveMethod === 'DELIVERY'} onClick={() => { setReceiveMethod('DELIVERY'); if (!hasDeliveryAddress || deliveryAddressCount > 1) onRequestDeliveryAddress?.(); }} className={`relative z-10 flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 ${receiveMethod === 'DELIVERY' ? 'text-white' : 'text-slate-700 hover:text-[var(--shopnest-action)]'}`}>
        <DeliveryAddressIcon className="size-5" />
        {hasDeliveryAddress ? 'Change delivery address' : 'Add delivery address'}
      </button>
      <button type="button" aria-pressed={receiveMethod === 'PICKUP'} aria-expanded={Boolean(pickupGroup)} onClick={requestPickupLocations} className={`relative z-10 flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 ${receiveMethod === 'PICKUP' ? 'text-white' : 'text-slate-700 hover:text-[var(--shopnest-action)]'}`}>
        <PickupStoreIcon className="size-5" />
        Find pickup nearby
      </button>
    </div>
    {quote.isFetching && location && <p role="status" className="mt-4 text-sm text-slate-600">Checking availability…</p>}
    {quote.isError && <div role="alert" className="mt-4 text-sm text-red-700">Availability could not be loaded. <button type="button" className="font-semibold underline" onClick={() => void quote.refetch()}>Try again</button></div>}
    {receiveMethod === 'PICKUP' && quote.isSuccess && !quote.isFetching && quote.data.some(group => !group.pickupLocations.some(point => selected[group.vendorId] === `PICKUP:${point.id}`)) && <div className="mt-5 space-y-4 pt-5">{quote.data.length === 0 ? <div className="py-3 text-center"><strong className="text-sm text-slate-800">No pickup locations found</strong><p className="mt-1 text-xs leading-5 text-slate-500">ShopNest pickup locations will appear here when they are available.</p></div> : quote.data.map(group => {
      const chosen = group.pickupLocations.find(point => selected[group.vendorId] === `PICKUP:${point.id}`);
      const noOptions = group.pickupLocations.length === 0;
      if (chosen) return null;
      return <fieldset key={group.vendorId} className="text-sm"><legend className="font-bold text-slate-900">Sold by {group.vendorName}</legend>{group.unavailableOfferIds.length ? <p className="mt-2 text-red-700">Some items are no longer available in the requested quantity. Review your cart.</p> : noOptions ? <div className="mt-3 flex items-start gap-3 rounded-xl bg-white p-4 ring-1 ring-slate-200/80"><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500"><svg viewBox="0 0 24 24" fill="none" className="size-4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Z" /><circle cx="12" cy="9" r="2.2" /></svg></span><span><strong className="text-slate-800">No pickup location has every item available</strong><span className="mt-1 block text-xs leading-5 text-slate-500">Pickup locations and hours are managed by the seller. Choose delivery if pickup stock is unavailable.</span></span></div> : <div className="mt-3 grid gap-3">
        {group.pickupLocations.length > 0 && <button type="button" onClick={() => setPickupGroup(group)} className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#667085]"><span className="flex items-center justify-between gap-3"><strong>Store pickup</strong><span className="font-semibold text-emerald-700">Free</span></span><span className="mt-2 block text-xs leading-5 text-slate-500">Choose from {group.pickupLocations.length} nearby {group.pickupLocations.length === 1 ? 'location' : 'locations'} and select a pickup time.</span></button>}
      </div>}</fieldset>;
    })}</div>}
    {pickupGroup && <PickupLocationDialog group={pickupGroup} selectedId={savedPickupIds[pickupGroup.vendorId]} selectedTime={pickupTimes[pickupGroup.vendorId]} onSelect={(id, time) => { setSavedPickupIds(current => ({ ...current, [pickupGroup.vendorId]: id })); setSelected(current => ({ ...current, [pickupGroup.vendorId]: `PICKUP:${id}` })); setPickupTimes(current => ({ ...current, [pickupGroup.vendorId]: time })); }} onClose={() => setPickupGroup(null)} />}
  </section>;
}
