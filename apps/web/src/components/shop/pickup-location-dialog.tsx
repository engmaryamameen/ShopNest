'use client';

import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import type { CartFulfillmentGroup } from '@/lib/api-types';

export function PickupLocationDialog({ group, selectedId, onSelect, onClose }: { group: CartFulfillmentGroup; selectedId?: string; onSelect: (id: string) => void; onClose: () => void }) {
  const dialog = usePreviewDialog();
  return <dialog ref={dialog} aria-labelledby="pickup-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto max-h-[min(42rem,90dvh)] w-[min(42rem,calc(100%-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50">
    <div className="flex max-h-[min(42rem,90dvh)] flex-col">
      <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 id="pickup-dialog-title" className="text-lg font-bold">Select a pickup location</h2><p className="mt-1 text-sm text-slate-500">Available for items from {group.vendorName}</p></div><button type="button" autoFocus onClick={onClose} aria-label="Close pickup locations" className="grid size-10 shrink-0 place-items-center rounded-full text-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-700">×</button></header>
      <div className="overflow-y-auto px-5 py-4 sm:px-6"><p className="text-sm leading-6 text-slate-600">{group.pickupLocations.some(point => point.distanceKm !== null) ? 'Eligible locations are ordered by distance.' : 'Enter a location or use your location to see distances.'} Availability is checked again at checkout.</p>
        <ul className="mt-4 space-y-3">{group.pickupLocations.map(point => <li key={point.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-semibold">{point.name}</h3>{point.distanceKm !== null && <span className="text-sm text-slate-500">{point.distanceKm.toFixed(1)} km away</span>}</div><p className="mt-2 text-sm text-slate-600">{point.address}</p><p className="mt-1 text-sm text-slate-500">{point.openingHours}</p><button type="button" onClick={() => { onSelect(point.id); onClose(); }} className="mt-4 min-h-10 rounded-lg border border-sky-700 px-4 text-sm font-semibold text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">{selectedId === point.id ? 'Selected' : 'Pick up here'}</button></li>)}</ul>
      </div>
    </div>
  </dialog>;
}
