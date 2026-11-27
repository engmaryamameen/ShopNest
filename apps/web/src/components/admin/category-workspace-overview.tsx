import { PackageIcon } from '@/assets/icons';
import { CategoryTreeIcon } from '@/components/ui/icons/category-tree-icon';
import {
  CategoryHiddenIcon,
  CategoryVisibleIcon,
} from '@/components/ui/icons/category-visibility-icons';
import type { CategoryWorkspace } from './use-category-workspace';

export function CategoryWorkspaceOverview({ workspace: w }: { workspace: CategoryWorkspace }) {
  const total = w.items.length;
  const main = w.tree.roots.length;
  const visible = w.items.filter((item) => w.tree.visible.get(item.id)).length;
  const empty = w.items.filter((item) => !w.tree.productCounts.get(item.id)).length;
  const metrics = [
    {
      label: 'Total categories',
      value: total,
      detail: `${main} main · ${total - main} subcategories`,
      Icon: CategoryTreeIcon,
      color: 'bg-sky-50 text-sky-700',
    },
    {
      label: 'Visible categories',
      value: visible,
      detail: 'In storefront navigation',
      Icon: CategoryVisibleIcon,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Hidden categories',
      value: total - visible,
      detail: 'Hidden from storefront',
      Icon: CategoryHiddenIcon,
      color: 'bg-slate-100 text-slate-500',
    },
    {
      label: 'Empty categories',
      value: empty,
      detail: 'No products across the branch',
      Icon: PackageIcon,
      color: 'bg-amber-50 text-amber-700',
    },
  ];
  return (
    <dl aria-label="Category summary" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map(({ label, value, detail, Icon, color }) => (
        <div
          key={label}
          className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 shadow-[0_2px_12px_rgb(15_23_42_/_6%)]"
        >
          <div className="min-w-0">
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className="mt-1 text-2xl leading-8 font-semibold tracking-tight tabular-nums text-slate-900">
              {value}
            </dd>
            <p className="mt-0.5 truncate text-[11px] leading-4 text-slate-500" title={detail}>
              {detail}
            </p>
          </div>
          <span
            aria-hidden="true"
            className={`hidden size-9 shrink-0 place-items-center rounded-lg sm:grid ${color}`}
          >
            <Icon className="size-5 [&_path]:stroke-current" />
          </span>
        </div>
      ))}
    </dl>
  );
}
