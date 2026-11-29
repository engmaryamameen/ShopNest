'use client';

import { useEffect, useId, useState } from 'react';
import { AdminInput, AdminSelect } from '@/components/ui/admin-form';
import { api, ApiError } from '@/lib/api';
import type { ManagedProductContent, ManagedProductContentAttribute } from '@/lib/api-types';

type Draft = Pick<ManagedProductContentAttribute, 'groupName' | 'label' | 'value' | 'valueType' | 'unit' | 'position'>;
const empty = (): Draft => ({ groupName: 'Item details', label: '', value: '', valueType: 'TEXT', unit: null, position: 0 });

export function ProductContentEditor({ productId }: { productId: string }) {
  const fieldId = useId();
  const [data, setData] = useState<ManagedProductContent | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [conflicts, setConflicts] = useState<Array<{ id: string; label: string; source: string }>>([]);
  async function load() { try { setData(await api.adminProductContent(productId)); setError(''); } catch { setError('Could not load product content.'); } }
  useEffect(() => { void load(); }, [productId]); // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    setBusy(true); setError('');
    try { await api.saveProductContent(productId, editing, draft); setEditing(null); setDraft(empty()); await load(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not save content.'); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    setBusy(true); setError('');
    try { await api.removeProductContent(productId, id); if (editing === id) { setEditing(null); setDraft(empty()); } await load(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not remove content.'); }
    finally { setBusy(false); }
  }
  return <section className="mt-6 space-y-3 border-t border-slate-200 pt-5" aria-label="Structured product content">
    <h3 className="text-base font-semibold">Grouped product details</h3>
    <p className="text-sm text-slate-600">Edit shared catalog details. Changes are saved separately from the product form.</p>
    {error && <p role="alert" className="text-sm text-red-700">{error} <button type="button" onClick={() => void load()} className="underline">Retry</button></p>}
    {notice && <p role="status" className="text-sm text-slate-600">{notice}</p>}
    {conflicts.length > 0 && <ul className="list-inside list-disc text-sm text-amber-800" aria-label="Details that differ from the saved source">{conflicts.map(item => <li key={item.id}>{item.label} ({item.source})</li>)}</ul>}
    {!data && !error && <p className="text-sm text-slate-500">Loading details…</p>}
    {data && <>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); setError(''); try { await api.backfillProductContent(productId); await load(); } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not bring in existing specifications.'); } finally { setBusy(false); } }} className="text-sm font-semibold text-sky-700 hover:underline">Bring in existing specifications</button>
      {data.sources.some(source => source.record && ['AMAZON_BERKELEY', 'AMAZON'].includes(source.source)) && <button type="button" disabled={busy} onClick={async () => { setBusy(true); setError(''); setNotice(''); try { const result = await api.remapProductContent(productId); await load(); setConflicts(result.conflictDetails); setNotice(`${result.added} details added. ${result.conflicts} values differ from the source and were left unchanged.`); } catch (e) { setError(e instanceof ApiError ? e.message : 'Could not inspect source details.'); } finally { setBusy(false); } }} className="ml-4 text-sm font-semibold text-sky-700 hover:underline">Check saved source details</button>}
      {data.attributes.length > 0 && <ul className="space-y-2">{data.attributes.map(item => <li key={item.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm"><div className="min-w-0 flex-1"><span className="text-slate-500">{item.groupName} · {item.label}</span><p className="break-words font-medium">{Array.isArray(item.value) ? item.value.join(', ') : String(item.value)} {item.unit}</p><p className="text-xs text-slate-500">{item.hidden ? 'Hidden from the product page' : item.manuallyEdited ? 'Edited by administrator' : item.source ? `Source: ${item.source}` : 'Added by administrator'}</p></div><button type="button" onClick={() => { setEditing(item.id); setDraft({ groupName: item.groupName, label: item.label, value: item.value, valueType: item.valueType, unit: item.unit, position: item.position }); }} className="font-semibold text-sky-700">Edit</button>{item.hidden ? <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { await api.restoreProductContent(productId, item.id); await load(); } catch { setError('Could not restore detail.'); } finally { setBusy(false); } }} className="text-sky-700">Restore</button> : <button type="button" onClick={() => void remove(item.id)} disabled={busy} className="text-red-700">Hide</button>}</li>)}</ul>}
      <div className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
        <label className="text-sm">Group<AdminInput value={draft.groupName} onChange={e => setDraft({ ...draft, groupName: e.target.value })} /></label>
        <label className="text-sm">Label<AdminInput value={draft.label} onChange={e => setDraft({ ...draft, label: e.target.value })} /></label>
        <div className="text-sm"><label htmlFor={`${fieldId}-type`}>Type</label><AdminSelect id={`${fieldId}-type`} value={draft.valueType} options={[{ value: 'TEXT', label: 'Text' }, { value: 'NUMBER', label: 'Number' }, { value: 'BOOLEAN', label: 'Yes / no' }, { value: 'LIST', label: 'List' }]} onChange={value => { const type = value as Draft['valueType']; setDraft({ ...draft, valueType: type, value: type === 'BOOLEAN' ? false : type === 'NUMBER' ? 0 : type === 'LIST' ? [] : '' }); }} /></div>
        <div className="text-sm"><label htmlFor={`${fieldId}-value`}>Value{draft.valueType === 'LIST' ? ' (comma separated)' : ''}</label>{draft.valueType === 'BOOLEAN' ? <AdminSelect id={`${fieldId}-value`} value={String(draft.value)} options={[{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} onChange={value => setDraft({ ...draft, value: value === 'true' })} /> : <AdminInput id={`${fieldId}-value`} type={draft.valueType === 'NUMBER' ? 'number' : 'text'} value={Array.isArray(draft.value) ? draft.value.join(', ') : String(draft.value)} onChange={e => setDraft({ ...draft, value: draft.valueType === 'NUMBER' ? Number(e.target.value) : draft.valueType === 'LIST' ? e.target.value.split(',').map(v => v.trim()) : e.target.value })} />}</div>
        <label className="text-sm">Unit (optional)<AdminInput value={draft.unit ?? ''} onChange={e => setDraft({ ...draft, unit: e.target.value || null })} /></label>
        <label className="text-sm">Display order<AdminInput type="number" min="0" value={draft.position} onChange={e => setDraft({ ...draft, position: Number(e.target.value) })} /></label>
        <div className="flex gap-3"><button type="button" disabled={busy} onClick={() => void save()} className="rounded bg-sky-700 px-4 py-2 text-sm font-semibold text-white">{editing ? 'Save detail' : 'Add detail'}</button>{editing && <button type="button" onClick={() => { setEditing(null); setDraft(empty()); }}>Cancel</button>}</div>
      </div>
      {data.sources.map(source => <details key={`${source.source}:${source.externalId}`} className="rounded-lg border border-slate-200 p-3 text-sm"><summary className="cursor-pointer font-medium">Source record: {source.source}</summary>{source.record ? <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-all text-xs">{JSON.stringify(source.record.payload, null, 2)}</pre> : <p className="mt-2 text-slate-500">The original record was not retained for this import.</p>}</details>)}
    </>}
  </section>;
}
