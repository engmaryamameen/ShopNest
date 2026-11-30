'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import { api, ApiError } from '@/lib/api';
import type { AddressInput, AddressResponse } from '@/lib/api-types';
import { SelectedCheckIcon } from './checkout-icons';

const fieldClass = 'mt-1.5 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-400 focus:border-[#667085] focus:ring-2 focus:ring-[#667085]/20';

function formatAddress(address: AddressInput | AddressResponse) {
  return [address.line1, address.line2, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(', ');
}

export function DeliveryAddressDialog({ value, addresses, signedIn, initialName, initialPhone, onAddressCreated, onSave, onClose }: {
  value: string;
  addresses: AddressResponse[];
  signedIn: boolean;
  initialName: string;
  initialPhone: string;
  onAddressCreated: (address: AddressResponse) => void;
  onSave: (address: string, postalCode: string) => void;
  onClose: () => void;
}) {
  const dialog = usePreviewDialog();
  const [mode, setMode] = useState<'choose' | 'add'>(addresses.length ? 'choose' : 'add');
  const [form, setForm] = useState<AddressInput>({ fullName: initialName, phone: initialPhone || undefined, line1: '', line2: '', city: '', state: '', postalCode: '', country: 'Pakistan', label: 'Home' });
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [addressQuery, setAddressQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Awaited<ReturnType<typeof api.searchLocations>>>([]);
  const [searching, setSearching] = useState(false);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextAddressSearch = useRef(false);

  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  useEffect(() => {
    if (skipNextAddressSearch.current) {
      skipNextAddressSearch.current = false;
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const query = addressQuery.trim();
    if (query.length < 3) { setSuggestions([]); setSearching(false); return; }
    let active = true;
    setSearching(true);
    const timer = setTimeout(() => {
      void api.searchLocations(query).then(results => {
        if (active) setSuggestions(results);
      }).catch(() => {
        if (active) setSuggestions([]);
      }).finally(() => {
        if (active) setSearching(false);
      });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [addressQuery]);

  function requestClose() {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(onClose, 160);
  }

  function chooseSuggestion(suggestion: Awaited<ReturnType<typeof api.searchLocations>>[number]) {
    setForm(current => ({
      ...current,
      line1: suggestion.line1 || suggestion.label,
      city: suggestion.city || current.city,
      state: suggestion.state || current.state,
      postalCode: suggestion.postalCode || current.postalCode,
      country: suggestion.country || current.country,
    }));
    skipNextAddressSearch.current = true;
    setAddressQuery(suggestion.line1 || suggestion.label);
    setSuggestions([]);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startSaving(async () => {
      try {
        if (signedIn) {
          const created = await api.createAddress(form);
          onAddressCreated(created);
          onSave(formatAddress(created), created.postalCode);
        } else {
          onSave(formatAddress(form), form.postalCode);
        }
        requestClose();
      } catch (cause) {
        setError(cause instanceof ApiError ? cause.message : 'We could not save this address. Please try again.');
      }
    });
  }

  return <dialog ref={dialog} data-checkout-dialog data-closing={closing || undefined} aria-labelledby="delivery-dialog-title" onCancel={event => { event.preventDefault(); requestClose(); }} onClick={event => { if (event.target === event.currentTarget) requestClose(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(44rem,calc(100%-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50">
    <div className="flex max-h-[90dvh] flex-col">
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 id="delivery-dialog-title" className="text-lg font-bold">Choose a delivery address</h2><p className="mt-1 text-sm text-slate-500">Select a saved address or add one for this order.</p></div><button type="button" onClick={requestClose} aria-label="Close delivery address" className="grid size-9 place-items-center rounded-full text-xl text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#667085]">×</button></header>
      <div className="min-h-0 overflow-y-auto px-5 py-5 [scrollbar-color:#b7c3ce_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 sm:px-6">
        {mode === 'choose' ? <div key="choose" className="animate-[checkout-panel-in_180ms_cubic-bezier(.2,.8,.2,1)_both]">
          <div className="space-y-3">{addresses.map(address => {
            const details = formatAddress(address);
            const selected = details === value;
            return <button key={address.id} type="button" aria-pressed={selected} onClick={() => { onSave(details, address.postalCode); requestClose(); }} className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#667085] ${selected ? 'border-[var(--shopnest-action)] bg-sky-50/50' : 'border-slate-200 hover:border-slate-400'}`}>
              <span aria-hidden="true" className={`mt-0.5 grid size-5 shrink-0 place-items-center ${selected ? 'text-[var(--shopnest-action)]' : 'rounded-full border border-slate-300'}`}>{selected && <SelectedCheckIcon className="size-5" />}</span>
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><strong className="text-sm">{address.label || address.fullName}</strong>{address.isDefault && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">Default</span>}</span><span className="mt-1 block text-sm leading-5 text-slate-600">{details}</span>{address.phone && <span className="mt-1 block text-xs text-slate-500">{address.phone}</span>}</span>
            </button>;
          })}</div>
          <button type="button" onClick={() => setMode('add')} className="mt-5 min-h-11 w-full rounded-lg border border-dashed border-slate-300 px-4 text-sm font-semibold text-[var(--shopnest-action)] transition-colors hover:border-[var(--shopnest-action)] hover:bg-sky-50">+ Add a new address</button>
        </div> : <form key="add" onSubmit={submit} className="grid animate-[checkout-panel-in_180ms_cubic-bezier(.2,.8,.2,1)_both] gap-4 sm:grid-cols-2">
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{error}</p>}
          <label className="text-sm font-semibold">Address label<input maxLength={40} value={form.label ?? ''} onChange={event => setForm(current => ({ ...current, label: event.target.value }))} placeholder="Home or office" className={fieldClass} /></label>
          <label className="text-sm font-semibold">Recipient name<input required maxLength={120} autoComplete="name" value={form.fullName} onChange={event => setForm(current => ({ ...current, fullName: event.target.value }))} placeholder="First and last name" className={fieldClass} /></label>
          <label className="relative text-sm font-semibold sm:col-span-2">Street address
            <span className="relative mt-1.5 block"><span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 z-10 flex items-center text-slate-400"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4"><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></svg></span><input required maxLength={200} autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={suggestions.length > 0} value={addressQuery || form.line1} onChange={event => { setAddressQuery(event.target.value); setForm(current => ({ ...current, line1: event.target.value })); }} placeholder="Start typing an address" className={`${fieldClass} mt-0 pl-9`} /></span>
            {(searching || suggestions.length > 0) && <div role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">{searching ? <p className="px-3 py-3 text-sm font-normal text-slate-500">Searching addresses…</p> : suggestions.map(suggestion => <button key={suggestion.id} type="button" role="option" aria-selected="false" onClick={() => chooseSuggestion(suggestion)} className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left font-normal transition-colors hover:bg-sky-50 focus:bg-sky-50 focus:outline-none"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mt-0.5 size-4 shrink-0 text-[var(--shopnest-action)]"><path d="M12 21s7-5.2 7-12a7 7 0 1 0-14 0c0 6.8 7 12 7 12Z" /><circle cx="12" cy="9" r="2.2" /></svg><span><strong className="block text-sm text-slate-800">{suggestion.label}</strong><span className="mt-0.5 block text-xs leading-5 text-slate-500">{suggestion.details}</span></span></button>)}</div>}
          </label>
          <label className="text-sm font-semibold sm:col-span-2">Apartment, suite or landmark <span className="font-normal text-slate-500">(optional)</span><input maxLength={200} autoComplete="address-line2" value={form.line2 ?? ''} onChange={event => setForm(current => ({ ...current, line2: event.target.value }))} placeholder="Apartment, floor or nearby landmark" className={fieldClass} /></label>
          <label className="text-sm font-semibold">City<input required maxLength={100} autoComplete="address-level2" value={form.city} onChange={event => setForm(current => ({ ...current, city: event.target.value }))} placeholder="City" className={fieldClass} /></label>
          <label className="text-sm font-semibold">State or province<input maxLength={100} autoComplete="address-level1" value={form.state ?? ''} onChange={event => setForm(current => ({ ...current, state: event.target.value }))} placeholder="State or province" className={fieldClass} /></label>
          <label className="text-sm font-semibold">Postal code<input required maxLength={20} autoComplete="postal-code" value={form.postalCode} onChange={event => setForm(current => ({ ...current, postalCode: event.target.value }))} placeholder="Postal code" className={fieldClass} /></label>
          <label className="text-sm font-semibold">Country<input required maxLength={60} autoComplete="country-name" value={form.country} onChange={event => setForm(current => ({ ...current, country: event.target.value }))} placeholder="Country" className={fieldClass} /></label>
          <label className="text-sm font-semibold sm:col-span-2">Delivery phone <span className="font-normal text-slate-500">(optional)</span><input maxLength={30} type="tel" autoComplete="tel" value={form.phone ?? ''} onChange={event => setForm(current => ({ ...current, phone: event.target.value }))} placeholder="Phone number for delivery updates" className={fieldClass} /></label>
          <p className="text-xs leading-5 text-slate-500 sm:col-span-2">{signedIn ? 'This address will be saved to your ShopNest address book for future orders.' : 'Sign in to save addresses for future orders.'}</p>
          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4 sm:col-span-2">{addresses.length > 0 && <button type="button" onClick={() => setMode('choose')} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-slate-600">Back to saved addresses</button>}<button type="button" onClick={requestClose} className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700">Cancel</button><button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-[var(--shopnest-action)] px-5 text-sm font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : signedIn ? 'Save and use address' : 'Use this address'}</button></div>
        </form>}
      </div>
    </div>
  </dialog>;
}
