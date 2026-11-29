'use client';

import { useMemo, useState } from 'react';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import type { CartFulfillmentGroup } from '@/lib/api-types';

function mapUrl(latitude: number, longitude: number) {
  const span = 0.025;
  const bbox = [longitude - span, latitude - span, longitude + span, latitude + span].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${latitude},${longitude}`)}`;
}

export function PickupLocationDialog({ group, selectedId, selectedTime, onSelect, onClose }: { group: CartFulfillmentGroup; selectedId?: string; selectedTime?: string; onSelect: (id: string, time: string) => void; onClose: () => void }) {
  const dialog = usePreviewDialog();
  const initial = group.pickupLocations.find(point => point.id === selectedId) ?? group.pickupLocations[0];
  const [activeId, setActiveId] = useState(initial?.id);
  const [time, setTime] = useState(selectedTime ?? '10:00');
  const active = group.pickupLocations.find(point => point.id === activeId) ?? initial;
  const src = useMemo(() => active && Number.isFinite(active.latitude) && Number.isFinite(active.longitude) ? mapUrl(active.latitude, active.longitude) : null, [active]);

  return <dialog ref={dialog} aria-labelledby="pickup-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto h-[min(46rem,92dvh)] w-[min(68rem,calc(100%-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50">
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 id="pickup-dialog-title" className="text-lg font-bold">Choose a pickup location</h2><p className="mt-1 text-sm text-slate-500">Locations available near your postal code for {group.vendorName}</p></div><button type="button" autoFocus onClick={onClose} aria-label="Close pickup locations" className="grid size-9 shrink-0 place-items-center rounded-full text-xl text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#667085]">×</button></header>
      <div className="grid min-h-0 flex-1 md:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="min-h-0 overflow-y-auto border-r border-slate-100 p-4 [scrollbar-color:#b7c3ce_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 sm:p-5">
          <p className="text-sm leading-5 text-slate-600">Choose a store address, then select a convenient pickup time.</p>
          <ul className="mt-4 space-y-2">{group.pickupLocations.map((point, index) => {
            const selected = point.id === active?.id;
            return <li key={point.id}><button type="button" aria-pressed={selected} onClick={() => setActiveId(point.id)} className={`w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#667085] ${selected ? 'border-[var(--shopnest-action)] bg-sky-50/60' : 'border-slate-200 hover:border-slate-400'}`}><span className="flex items-start gap-3"><span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${selected ? 'bg-[var(--shopnest-action)] text-white' : 'bg-slate-100 text-slate-600'}`}>{index + 1}</span><span className="min-w-0"><strong className="block text-sm">{point.name}</strong><span className="mt-1 block text-xs leading-5 text-slate-600">{point.address}</span><span className="mt-1 block text-xs text-slate-500">{point.openingHours}{point.distanceKm !== null ? ` · ${point.distanceKm.toFixed(1)} km away` : ''}</span></span></span></button></li>;
          })}</ul>
          {active && <div className="mt-4 border-t border-slate-100 pt-4"><label className="text-sm font-semibold text-slate-800">Pickup time<input type="time" required value={time} onChange={event => setTime(event.target.value)} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none hover:border-slate-400 focus:border-[#667085] focus:ring-2 focus:ring-[#667085]/20" /></label><p className="mt-2 text-xs leading-5 text-slate-500">Choose a time within the location’s opening hours. The store will confirm availability.</p><button type="button" onClick={() => { onSelect(active.id, time); onClose(); }} disabled={!time} className="mt-4 min-h-11 w-full rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-semibold text-white disabled:opacity-50">Use this pickup location</button></div>}
        </div>
        <div className="relative min-h-72 bg-slate-100">{src ? <iframe key={src} title={`Map showing ${active?.name}`} src={src} className="absolute inset-0 h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer" /> : <div className="grid h-full place-items-center px-6 text-center text-sm text-slate-500">Map coordinates are unavailable for this location.</div>}</div>
      </div>
    </div>
  </dialog>;
}
