'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { PickupLocation, VendorFulfillmentSettings as Settings, VendorOfferResponse } from '@/lib/api-types';
import { formatPrice } from '@/lib/format-price';

const input = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100';
const button = 'rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50';
const section = 'rounded-xl border border-slate-200 bg-white p-5 sm:p-6';

export function VendorFulfillmentSettings({ initialSettings, offers }: { initialSettings: Settings; offers: VendorOfferResponse[] }) {
  const [settings, setSettings] = useState(initialSettings);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const [editing, setEditing] = useState<PickupLocation | null>(null);
  const [formVersion, setFormVersion] = useState(0);

  async function save(action: () => Promise<unknown>, message: string, onSuccess?: () => void) {
    if (busy) return;
    setBusy(true); setNotice(null);
    try {
      await action();
      setSettings(await api.vendorFulfillment());
      setNotice({ text: message, error: false });
      onSuccess?.();
    } catch (error) {
      setNotice({ text: error instanceof ApiError ? error.message : 'Unable to save or refresh settings. Please try again.', error: true });
    } finally { setBusy(false); }
  }

  function saveArea(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; const data = new FormData(form);
    void save(() => api.vendorSaveArea({ postalCode: String(data.get('postalCode')), feeCents: Math.round(Number(data.get('fee')) * 100), active: data.get('active') === 'on' }), 'Delivery area saved.', () => form.reset());
  }
  function saveLocation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void save(() => api.vendorSavePickup({ name: String(data.get('name')).trim(), address: String(data.get('address')).trim(), openingHours: String(data.get('hours')).trim(), latitude: Number(data.get('latitude')), longitude: Number(data.get('longitude')), active: data.get('active') === 'on' }, editing?.id), 'Pickup location saved.', () => { setEditing(null); setFormVersion(v => v + 1); });
  }
  function saveStock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    void save(() => api.vendorSavePickupStock(String(data.get('location')), { vendorOfferId: String(data.get('offer')), quantity: Number(data.get('quantity')) }), 'Pickup stock saved.');
  }

  return <div className="mx-auto max-w-5xl space-y-5 text-slate-900">
    <div><h1 className="text-2xl font-bold">Fulfillment settings</h1><p className="mt-1 text-sm text-slate-600">Set the areas you serve and where customers can collect your products. Only store owners can change these settings.</p></div>
    {notice && <p role={notice.error ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${notice.error ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{notice.text}</p>}
    <section className={section}><h2 className="text-lg font-bold">Delivery areas</h2><p className="mt-1 text-sm text-slate-600">Enter an exact postal code and your fee for that area. Saving the same code updates it.</p>
      {settings.deliveryAreas.length ? <ul className="mt-4 divide-y divide-slate-100 border-y border-slate-100">{settings.deliveryAreas.map(area => <li key={area.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"><span className="font-semibold">{area.postalCode}</span><span>{formatPrice(area.feeCents)} · {area.active ? 'Active' : 'Inactive'}</span></li>)}</ul> : <p className="mt-4 text-sm text-slate-500">No delivery areas configured.</p>}
      <form onSubmit={saveArea} className="mt-5 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto_auto]"><label className="text-sm font-medium">Postal code<input className={input} name="postalCode" maxLength={20} required /></label><label className="text-sm font-medium">Delivery fee (USD)<input className={input} name="fee" type="number" min="0" max="100000" step="0.01" required /></label><label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked /> Active</label><button className={button} disabled={busy}>Save area</button></form>
    </section>
    <section className={section}><h2 className="text-lg font-bold">Pickup locations</h2><p className="mt-1 text-sm text-slate-600">Use accurate coordinates so nearby customers can compare eligible locations.</p>
      {settings.pickupLocations.length ? <ul className="mt-4 divide-y divide-slate-100 border-y border-slate-100">{settings.pickupLocations.map(location => <li key={location.id} className="flex flex-wrap justify-between gap-3 py-3"><div><p className="font-semibold">{location.name} <span className="text-xs font-normal text-slate-500">· {location.active ? 'Active' : 'Inactive'}</span></p><p className="mt-1 text-sm text-slate-600">{location.address} · {location.openingHours}</p></div><button type="button" onClick={() => { setEditing(location); setFormVersion(v => v + 1); }} className="text-sm font-semibold text-sky-700 hover:underline">Edit</button></li>)}</ul> : <p className="mt-4 text-sm text-slate-500">No pickup locations configured.</p>}
      <form key={formVersion} onSubmit={saveLocation} className="mt-5 grid gap-3 sm:grid-cols-2"><h3 className="font-semibold sm:col-span-2">{editing ? `Edit ${editing.name}` : 'Add a location'}</h3><label className="text-sm font-medium">Name<input name="name" className={input} defaultValue={editing?.name} maxLength={120} required /></label><label className="text-sm font-medium">Opening hours<input name="hours" className={input} defaultValue={editing?.openingHours} maxLength={500} required /></label><label className="text-sm font-medium sm:col-span-2">Address<input name="address" className={input} defaultValue={editing?.address} maxLength={500} required /></label><label className="text-sm font-medium">Latitude<input name="latitude" className={input} type="number" min="-90" max="90" step="any" defaultValue={editing?.latitude} required /></label><label className="text-sm font-medium">Longitude<input name="longitude" className={input} type="number" min="-180" max="180" step="any" defaultValue={editing?.longitude} required /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={editing?.active ?? true} /> Active</label><div className="flex flex-wrap justify-end gap-3">{editing && <button type="button" onClick={() => { setEditing(null); setFormVersion(v => v + 1); }} className="text-sm font-semibold text-slate-600">Cancel editing</button>}<button className={button} disabled={busy}>Save location</button></div></form>
    </section>
    <section className={section}><h2 className="text-lg font-bold">Pickup stock</h2><p className="mt-1 text-sm text-slate-600">Set the quantity available at a location for each offer. Overall offer stock is checked separately.</p>
      {settings.pickupLocations.length && offers.length ? <form onSubmit={saveStock} className="mt-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_8rem_auto]"><label className="text-sm font-medium">Location<select className={input} name="location" required>{settings.pickupLocations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label><label className="text-sm font-medium">Offer<select className={input} name="offer" required>{offers.map(o => <option key={o.id} value={o.id}>{o.product?.name ?? o.vendorSku} · {o.vendorSku}</option>)}</select></label><label className="text-sm font-medium">Quantity<input className={input} name="quantity" type="number" min="0" step="1" required /></label><button className={button} disabled={busy}>Save stock</button></form> : <p className="mt-4 text-sm text-slate-500">Add a pickup location and an offer before setting stock.</p>}
      {settings.pickupLocations.some(l => l.stock.length) && <ul className="mt-5 space-y-2 text-sm text-slate-600">{settings.pickupLocations.flatMap(l => l.stock.map(s => <li key={`${l.id}-${s.vendorOfferId}`}><span className="font-medium text-slate-800">{l.name}</span> · {offers.find(o => o.id === s.vendorOfferId)?.vendorSku ?? 'Unavailable offer'}: {s.quantity}</li>))}</ul>}
    </section>
  </div>;
}
