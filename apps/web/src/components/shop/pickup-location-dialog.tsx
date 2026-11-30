'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import type { CartFulfillmentGroup } from '@/lib/api-types';

function mapUrl(latitude: number, longitude: number) {
  const span = 0.025;
  const bbox = [longitude - span, latitude - span, longitude + span, latitude + span].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

function formatTime(value: string) {
  const [hourValue, minute = '00'] = value.split(':');
  const hour = Number(hourValue);
  if (!Number.isFinite(hour)) return value;
  return `${hour % 12 || 12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function pickupSlots(openingHours: string) {
  const matches = [...openingHours.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi)];
  const toMinutes = (match: RegExpMatchArray) => {
    const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
    return hour * 60 + Number(match[2] ?? 0);
  };
  const start = matches[0] ? toMinutes(matches[0]) : 9 * 60;
  const end = matches[1] ? toMinutes(matches[1]) : 21 * 60;
  const slots: string[] = [];
  for (let value = start; value <= end - 30; value += 30) {
    slots.push(`${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`);
  }
  return slots.length ? slots : ['10:00'];
}

function PickupTimePicker({ openingHours, value, onChange }: { openingHours: string; value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const slots = useMemo(() => pickupSlots(openingHours), [openingHours]);

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  useEffect(() => {
    if (!slots.includes(value)) onChange(slots[0]);
  }, [onChange, slots, value]);

  return <div ref={root} className="relative mt-2">
    <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(current => !current)} className="flex h-11 w-full items-center justify-between rounded-lg border border-slate-300 bg-white px-3 text-left text-sm font-semibold text-slate-800 outline-none transition hover:border-slate-400 focus-visible:border-[#667085] focus-visible:ring-2 focus-visible:ring-[#667085]/20">
      <span>{formatTime(value)}</span>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={`size-4 text-slate-600 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}><path d="m7 10 5 5 5-5" /></svg>
    </button>
    <div className={`absolute inset-x-0 top-[calc(100%+0.4rem)] z-20 origin-top overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl transition duration-200 ${open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
      <div role="listbox" aria-label="Available pickup times" className="max-h-52 overflow-y-auto p-1.5 [scrollbar-color:#b7c3ce_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
        {slots.map(slot => <button key={slot} type="button" role="option" aria-selected={slot === value} onClick={() => { onChange(slot); setOpen(false); }} className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 text-left text-sm transition-colors ${slot === value ? 'bg-sky-50 font-bold text-[var(--shopnest-action)]' : 'text-slate-700 hover:bg-slate-50'}`}>
          <span>{formatTime(slot)}</span>{slot === value && <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="currentColor"><path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4l3.3 3.3 6.8-6.8a1 1 0 0 1 1.4 0Z" clipRule="evenodd" /></svg>}
        </button>)}
      </div>
    </div>
  </div>;
}

export function PickupLocationDialog({ group, selectedId, selectedTime, onSelect, onClose }: { group: CartFulfillmentGroup; selectedId?: string; selectedTime?: string; onSelect: (id: string, time: string) => void; onClose: () => void }) {
  const dialog = usePreviewDialog();
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  function requestClose() {
    if (closing) return;
    setClosing(true);
    closeTimer.current = setTimeout(onClose, 160);
  }
  const initial = group.pickupLocations.find(point => point.id === selectedId) ?? group.pickupLocations[0];
  const [activeId, setActiveId] = useState(initial?.id);
  const [time, setTime] = useState(selectedTime ?? '10:00');
  const active = group.pickupLocations.find(point => point.id === activeId) ?? initial;
  const src = useMemo(() => active && Number.isFinite(active.latitude) && Number.isFinite(active.longitude) ? mapUrl(active.latitude, active.longitude) : null, [active]);

  return <dialog ref={dialog} data-checkout-dialog data-closing={closing || undefined} aria-labelledby="pickup-dialog-title" onCancel={event => { event.preventDefault(); requestClose(); }} onClick={event => { if (event.target === event.currentTarget) requestClose(); }} className="fixed inset-0 m-auto h-[min(42rem,86dvh)] w-[min(68rem,calc(100%-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50">
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-5 py-3 sm:px-6"><div><h2 id="pickup-dialog-title" className="text-lg font-bold">Choose a pickup location</h2><p className="mt-1 text-sm text-slate-500">Select an available {group.vendorName} store and pickup time.</p></div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={() => { if (!active || !time) return; onSelect(active.id, time); requestClose(); }} disabled={!active || !time} className="min-h-10 rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-50">Use this pickup location</button><button type="button" autoFocus onClick={requestClose} aria-label="Close pickup locations" className="grid size-9 shrink-0 place-items-center rounded-full text-xl text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#667085]">×</button></div></header>
      <div className="grid min-h-0 flex-1 md:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="min-h-0 overflow-y-auto border-r border-slate-100 p-4 [scrollbar-color:#b7c3ce_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 sm:p-5">
          <p className="text-sm leading-5 text-slate-600">Choose a store address, then select a convenient pickup time.</p>
          <ul className="mt-4 space-y-2">{group.pickupLocations.map((point, index) => {
            const selected = point.id === active?.id;
            return <li key={point.id}><button type="button" aria-pressed={selected} onClick={() => setActiveId(point.id)} className={`w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#667085] ${selected ? 'border-[var(--shopnest-action)] bg-sky-50/60' : 'border-slate-200 hover:border-slate-400'}`}><span className="flex items-start gap-3"><span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${selected ? 'bg-[var(--shopnest-action)] text-white' : 'bg-slate-100 text-slate-600'}`}>{index + 1}</span><span className="min-w-0"><strong className="block text-sm">{point.name}</strong><span className="mt-1 block text-xs leading-5 text-slate-600">{point.address}</span><span className="mt-1 block text-xs text-slate-500">{point.openingHours}{point.distanceKm !== null ? ` · ${point.distanceKm.toFixed(1)} km away` : ''}</span></span></span></button></li>;
          })}</ul>
          {active && <div className="mt-4 border-t border-slate-100 pt-4"><label className="text-sm font-semibold text-slate-800">Pickup time</label><PickupTimePicker openingHours={active.openingHours} value={time} onChange={setTime} /><p className="mt-2 text-xs leading-5 text-slate-500">Available times follow this store’s opening hours. The store will confirm your selected slot.</p></div>}
        </div>
        <div className="relative min-h-72 bg-slate-100">{src ? <iframe key={src} title={`Map showing ${active?.name}`} src={src} className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer" /> : <div className="grid h-full place-items-center px-6 text-center text-sm text-slate-500">Map coordinates are unavailable for this location.</div>}</div>
      </div>
    </div>
  </dialog>;
}
