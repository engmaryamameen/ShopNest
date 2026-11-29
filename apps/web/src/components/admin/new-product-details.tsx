'use client';

import { AdminInput, AdminSelect } from '@/components/ui/admin-form';

export type NewProductDetail = { groupName: string; label: string; value: string; valueType: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'LIST'; unit: string };

export function NewProductDetails({ details, onChange }: { details: NewProductDetail[]; onChange: (details: NewProductDetail[]) => void }) {
  function update(index: number, value: Partial<NewProductDetail>) { onChange(details.map((item, i) => i === index ? { ...item, ...value } : item)); }
  return <section className="mt-6 space-y-3 border-t border-slate-200 pt-5" aria-label="Grouped product details">
    <h3 className="text-base font-semibold">Grouped product details</h3>
    <p className="text-sm text-slate-600">Add optional details such as materials, measurements, or features. These appear in the product specifications.</p>
    {details.map((item, index) => <div key={index} className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-2">
      <label className="text-sm">Group<AdminInput aria-label={`Detail ${index + 1} group`} value={item.groupName} onChange={e => update(index, { groupName: e.target.value })} placeholder="For example, Materials & care" /></label>
      <label className="text-sm">Label<AdminInput aria-label={`Detail ${index + 1} label`} value={item.label} onChange={e => update(index, { label: e.target.value })} placeholder="For example, Material" /></label>
      <div className="text-sm"><label htmlFor={`new-detail-type-${index}`}>Type</label><AdminSelect id={`new-detail-type-${index}`} value={item.valueType} options={[{ value: 'TEXT', label: 'Text' }, { value: 'NUMBER', label: 'Number' }, { value: 'BOOLEAN', label: 'Yes / no' }, { value: 'LIST', label: 'List' }]} onChange={value => update(index, { valueType: value as NewProductDetail['valueType'], value: value === 'BOOLEAN' ? 'true' : '' })} /></div>
      <div className="text-sm"><label htmlFor={`new-detail-value-${index}`}>Value{item.valueType === 'LIST' ? ' (comma separated)' : ''}</label>{item.valueType === 'BOOLEAN' ? <AdminSelect id={`new-detail-value-${index}`} value={item.value} options={[{value:'true',label:'Yes'},{value:'false',label:'No'}]} onChange={value => update(index, { value })} /> : <AdminInput id={`new-detail-value-${index}`} type={item.valueType === 'NUMBER' ? 'number' : 'text'} value={item.value} onChange={e => update(index, { value: e.target.value })} />}</div>
      <label className="text-sm">Unit (optional)<AdminInput aria-label={`Detail ${index + 1} unit`} value={item.unit} onChange={e => update(index, { unit: e.target.value })} /></label>
      <button type="button" className="self-end justify-self-start py-2 text-sm text-red-700" onClick={() => onChange(details.filter((_, i) => i !== index))}>Remove detail {index + 1}</button>
    </div>)}
    <button type="button" className="text-sm font-semibold text-sky-700" disabled={details.length >= 100} onClick={() => onChange([...details, { groupName: '', label: '', value: '', valueType: 'TEXT', unit: '' }])}>Add grouped detail</button>
  </section>;
}
