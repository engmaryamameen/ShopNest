'use client';

import { useState } from 'react';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';

export function DeliveryAddressDialog({ value, onSave, onClose }: { value: string; onSave: (address: string) => void; onClose: () => void }) {
  const dialog = usePreviewDialog();
  const [address, setAddress] = useState(value);
  return <dialog ref={dialog} aria-labelledby="delivery-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(36rem,calc(100%-2rem))] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50">
    <header className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6"><h2 id="delivery-dialog-title" className="text-lg font-bold">Delivery address</h2><button type="button" onClick={onClose} aria-label="Close delivery address" className="grid size-10 place-items-center rounded-full text-xl text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-700">×</button></header>
    <form onSubmit={event => { event.preventDefault(); if (address.trim()) { onSave(address.trim()); onClose(); } }} className="space-y-4 p-5 sm:p-6"><p className="text-sm leading-6 text-slate-600">Enter the full address for this order, including street, city, region, postal code and country.</p><label className="block text-sm font-semibold">Full delivery address<textarea autoFocus required maxLength={500} rows={4} value={address} onChange={event => setAddress(event.target.value)} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100" /></label><p className="text-xs text-slate-500">Changing this address does not update your saved profile.</p><div className="flex flex-wrap justify-end gap-3"><button type="button" onClick={onClose} className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700">Cancel</button><button type="submit" disabled={!address.trim()} className="min-h-11 rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white disabled:opacity-50">Use this address</button></div></form>
  </dialog>;
}
