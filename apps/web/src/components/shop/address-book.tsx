'use client';

import { useToast } from '@/components/ui/toast';
import { useConfirmation } from '@/components/ui/confirmation-provider';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { usePreviewDialog } from '@/components/product/use-preview-dialog';
import { CloseIcon, MapPinIcon } from '@/assets/icons';
import type { ReactNode } from 'react';
import { AccountPageHeader } from './account/account-page-header';
import { api, ApiError } from '@/lib/api';
import type { AddressResponse } from '@/lib/api-types';

const EMPTY_FORM = { label: '', fullName: '', line1: '', line2: '', city: '', state: '', postalCode: '', country: '', phone: '' };
type AddressForm = typeof EMPTY_FORM;

const inputClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-[#667085] focus:ring-2 focus:ring-[#667085]/20';

function AddressModal({ title, onClose, pending, children }: { title: string; onClose: () => void; pending: boolean; children: ReactNode }) {
  const dialog = usePreviewDialog();
  return <dialog ref={dialog} aria-labelledby="address-dialog-title" data-shop-modal onCancel={event => { event.preventDefault(); if (!pending) onClose(); }} onClick={event => { if (event.target === event.currentTarget && !pending) onClose(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(680px,calc(100vw-24px))] overflow-hidden rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-[0_24px_80px_rgba(15,23,42,0.24)] outline-none backdrop:bg-slate-950/45">
    <div className="flex max-h-[90dvh] flex-col"><header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6"><div><h2 id="address-dialog-title" className="text-lg font-semibold">{title}</h2><p className="mt-1 text-sm text-slate-500">Used for future orders only</p></div><button type="button" autoFocus disabled={pending} onClick={onClose} aria-label="Close address form" className="grid size-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:opacity-50"><CloseIcon className="size-4" /></button></header><div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-6">{children}</div></div>
  </dialog>;
}

export function AddressBook({ addresses }: { addresses: AddressResponse[] }) {
  const notify = useToast();
  const router = useRouter();
  const ask = useConfirmation();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AddressForm>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setShowForm(true);
  }

  function startEdit(address: AddressResponse) {
    setEditingId(address.id);
    setForm({
      label: address.label ?? '', fullName: address.fullName, line1: address.line1,
      line2: address.line2 ?? '', city: address.city, state: address.state ?? '',
      postalCode: address.postalCode, country: address.country, phone: address.phone ?? '',
    });
    setError(null);
    setShowForm(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const payload = {
          ...form,
          label: form.label || undefined,
          line2: form.line2 || undefined,
          state: form.state || undefined,
          phone: form.phone || undefined,
        };
        if (editingId) await api.updateAddress(editingId, payload);
        else await api.createAddress(payload);
        notify({ title: editingId ? 'Address updated' : 'Address added', message: 'Your saved addresses are up to date.', tone: 'success' });
        setForm(EMPTY_FORM);
        setEditingId(null);
        setShowForm(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'We couldn’t save this address. Please try again.');
      }
    });
  }

  function setDefault(id: string) {
    startTransition(async () => {
      try {
        await api.setDefaultAddress(id);
        notify({ title: 'Default address updated', message: 'Your preference has been saved.', tone: 'success' });
        router.refresh();
      } catch (err) {
        notify({ message: err instanceof ApiError ? err.message : 'Could not set default' });
      }
    });
  }

  async function remove(id: string) {
    const address = addresses.find((item) => item.id === id);
    if (
      !(await ask({
        title: 'Remove saved address?',
        description: 'This address will be removed from your saved addresses.',
        subject: address ? `${address.fullName} · ${address.line1}` : undefined,
        confirmLabel: 'Remove address',
        tone: 'danger',
      }))
    )
      return;
    startTransition(async () => {
      try {
        await api.removeAddress(id);
        notify({ title: 'Address removed', message: 'Your saved addresses are up to date.', tone: 'success' });
        router.refresh();
      } catch (err) {
        notify({ message: err instanceof ApiError ? err.message : 'Could not remove address' });
      }
    });
  }

  return (
    <div>
      <AccountPageHeader title="Addresses" description="Manage your saved shipping addresses." action={addresses.length > 0 ? <button type="button" onClick={startCreate} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white transition hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"><span aria-hidden="true" className="text-lg leading-none">+</span>Add address</button> : undefined} />

      {showForm && (
        <AddressModal title={editingId ? 'Edit address' : 'Add an address'} pending={isPending} onClose={() => { setShowForm(false); setEditingId(null); setError(null); }}>
        <form onSubmit={handleSave}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {error && (
            <div role="alert" className="sm:col-span-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</div>
          )}
          <div>
            <label htmlFor="addr-label" className="mb-1.5 block text-sm font-medium text-slate-800">Address label <span className="font-normal text-slate-500">(optional)</span></label>
            <input id="addr-label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="Home or work" className={inputClass} />
          </div>
          <div>
            <label htmlFor="addr-name" className="mb-1.5 block text-sm font-medium text-slate-800">Full name</label>
            <input id="addr-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              autoComplete="name" className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="addr-line1" className="mb-1.5 block text-sm font-medium text-slate-800">Street address</label>
            <input id="addr-line1" required autoComplete="address-line1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} placeholder="Street and house number"
              className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="addr-line2" className="mb-1.5 block text-sm font-medium text-slate-800">Apartment, suite, etc. <span className="font-normal text-slate-500">(optional)</span></label>
            <input id="addr-line2" autoComplete="address-line2" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label htmlFor="addr-city" className="mb-1.5 block text-sm font-medium text-slate-800">City</label>
            <input id="addr-city" required autoComplete="address-level2" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label htmlFor="addr-state" className="mb-1.5 block text-sm font-medium text-slate-800">State or region <span className="font-normal text-slate-500">(optional)</span></label>
            <input id="addr-state" autoComplete="address-level1" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label htmlFor="addr-postal" className="mb-1.5 block text-sm font-medium text-slate-800">Postal code</label>
            <input id="addr-postal" required autoComplete="postal-code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label htmlFor="addr-country" className="mb-1.5 block text-sm font-medium text-slate-800">Country</label>
            <input id="addr-country" required autoComplete="country-name" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="addr-phone" className="mb-1.5 block text-sm font-medium text-slate-800">Phone number <span className="font-normal text-slate-500">(optional)</span></label>
            <input id="addr-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
          </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={isPending}
              className="inline-flex min-h-10 items-center rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white transition hover:bg-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:opacity-60">
              {isPending ? 'Saving…' : editingId ? 'Save changes' : 'Save address'}
            </button>
            <button type="button" disabled={isPending} onClick={() => { setShowForm(false); setEditingId(null); setError(null); }}
              className="inline-flex min-h-10 items-center rounded-lg px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2">
              Cancel
            </button>
          </div>
        </form>
        </AddressModal>
      )}

      {addresses.length === 0 && <section className="flex items-start gap-4 py-2"><span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-sky-50 text-sky-700"><MapPinIcon className="size-5" /></span><div><h2 className="text-base font-semibold leading-6 text-slate-900">No saved addresses</h2><p className="mt-1 text-sm leading-5 text-slate-600">Add an address for a quicker checkout.</p><button type="button" onClick={startCreate} className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Add address</button></div></section>}
      {addresses.length > 0 && (
        <div className="grid gap-x-8 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div key={addr.id} className="flex min-w-0 flex-col gap-4 border-b border-slate-100 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-slate-900">{addr.label || 'Saved address'}</p>
                  {addr.isDefault && <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800">Default</span>}
                </div>
                <p className="mt-1 text-sm text-slate-700">{addr.fullName}</p>
                <p className="mt-1 break-words text-sm leading-6 text-slate-600">
                  {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}{addr.state ? `, ${addr.state}` : ''} {addr.postalCode}, {addr.country}
                </p>
                {addr.phone && <p className="mt-1 text-sm text-slate-500">{addr.phone}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap gap-x-4 gap-y-2">
                <button onClick={() => startEdit(addr)} disabled={isPending} className="text-sm font-semibold text-sky-700 hover:text-sky-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500">Edit</button>
                {!addr.isDefault && (
                  <button onClick={() => setDefault(addr.id)} disabled={isPending} className="text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500">
                    Set as default
                  </button>
                )}
                <button onClick={() => remove(addr.id)} disabled={isPending} className="text-sm font-medium text-red-700 hover:text-red-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500">
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
