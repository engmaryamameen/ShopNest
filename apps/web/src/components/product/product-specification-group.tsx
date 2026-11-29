import type { ProductDetailResponse } from '@/lib/api-types';

type Entry = NonNullable<ProductDetailResponse['contentAttributes']>[number];

function displayValue(entry: Entry) {
  const value = Array.isArray(entry.value)
    ? entry.value.join(', ')
    : typeof entry.value === 'boolean'
      ? entry.value ? 'Yes' : 'No'
      : String(entry.value);
  const unit = entry.unit === 'inches' ? 'in' : entry.unit === 'pounds' ? 'lbs' : entry.unit;
  return `${value}${unit ? ` ${unit}` : ''}`;
}

export function ProductSpecificationGroup({ group, entries }: { group: string; entries: Entry[] }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-4 border-b border-slate-200 pb-2.5 text-base font-bold text-slate-900">{group}</h3>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {entries.map(entry => (
          <div key={entry.id} className="min-w-0">
            <dt className="text-[13px] font-medium leading-5 text-slate-500">
              {group === 'Measurements' ? entry.label.replace(/^Item\s+/i, '').replace(/^./, first => first.toUpperCase()) : entry.label}
            </dt>
            <dd className="mt-0.5 break-words text-base font-semibold leading-6 tabular-nums text-slate-900">
              {displayValue(entry)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
