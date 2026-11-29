'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminInput, AdminSelect } from '@/components/ui/admin-form';
import { NewProductDetails, type NewProductDetail } from '@/components/admin/new-product-details';
import { api, ApiError } from '@/lib/api';
import { categoryOptions } from '@/lib/category-tree';
import type { CategoryResponse } from '@/lib/api-types';

export function VendorNewProduct({ categories }: { categories: CategoryResponse[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [details, setDetails] = useState<NewProductDetail[]>([]);
  const [form, setForm] = useState({ name: '', description: '', categoryId: '', price: '', stock: '', imageUrl: '' });
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(''); setNotice('');
    if (details.some(d => !d.groupName.trim() || !d.label.trim() || !d.value.trim() || (d.valueType === 'NUMBER' && !Number.isFinite(Number(d.value))) || (d.valueType === 'LIST' && d.value.split(',').some(v => !v.trim())))) { setError('Complete each detail or remove it.'); return; }
    const priceCents = Math.round(Number(form.price) * 100), stockQuantity = Number(form.stock);
    if (!form.categoryId || !Number.isSafeInteger(priceCents) || priceCents <= 0 || !Number.isSafeInteger(stockQuantity) || stockQuantity < 0) { setError('Choose a category and enter a valid price and stock quantity.'); return; }
    setBusy(true);
    try {
      await api.vendorCreateProduct({ name: form.name.trim(), description: form.description.trim(), categoryId: form.categoryId, priceCents, stockQuantity, ...(form.imageUrl.trim() ? { imageUrls: [form.imageUrl.trim()] } : {}), contentAttributes: details.map((d, position) => ({ groupName: d.groupName, label: d.label, valueType: d.valueType, value: d.valueType === 'NUMBER' ? Number(d.value) : d.valueType === 'BOOLEAN' ? d.value === 'true' : d.valueType === 'LIST' ? d.value.split(',').map(v => v.trim()) : d.value, unit: d.unit || null, position })) });
      setOpen(false); setDetails([]); setForm({ name: '', description: '', categoryId: '', price: '', stock: '', imageUrl: '' }); setNotice('Product submitted for administrator review.'); router.refresh();
    } catch (err) { setError(err instanceof ApiError ? err.message : 'Could not submit product. Please try again.'); } finally { setBusy(false); }
  }
  return <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-slate-900">New to the catalog?</h2><p className="text-sm text-slate-600">Submit a product for review, including its optional specifications.</p></div><button type="button" onClick={() => { setOpen(!open); setError(''); }} className="rounded-lg border border-sky-700 px-4 py-2 text-sm font-semibold text-sky-700">{open ? 'Close' : 'Add a product'}</button></div>
    {notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
    {open && <form onSubmit={submit} className="mt-5 space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <label className="block text-sm">Product name<AdminInput required minLength={2} maxLength={200} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
      <label className="block text-sm">Description<textarea required minLength={10} className="mt-1 min-h-24 w-full rounded-md border border-slate-300 p-3" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
      <div className="text-sm"><label htmlFor="vendor-new-category">Category</label><AdminSelect id="vendor-new-category" value={form.categoryId} options={[{ value: '', label: 'Select a category' }, ...categoryOptions(categories).map(category => ({ value: category.id, label: category.path }))]} onChange={categoryId => setForm({ ...form, categoryId })} /></div>
      <label className="block text-sm">Product image URL (optional)<AdminInput type="url" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} /></label>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm">Price (USD)<AdminInput required type="number" min="0.01" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></label><label className="text-sm">Stock<AdminInput required type="number" min="0" step="1" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} /></label></div>
      <NewProductDetails details={details} onChange={setDetails} />
      <button disabled={busy} type="submit" className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Submitting…' : 'Submit for review'}</button>
    </form>}
  </section>;
}
