import { GridIcon } from '@/assets/icons';
import { CategoryTreeIcon } from '@/components/ui/icons/category-tree-icon';
import type { CategoryView } from './use-category-view';
import { categoryFocus } from './category-workspace.styles';

export function CategoryViewControls({
  view,
  onChange,
}: {
  view: CategoryView;
  onChange: (view: CategoryView) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Category layout"
      className="inline-flex shrink-0 gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5"
    >
      {(
        [
          { value: 'grid', label: 'Grid', Icon: GridIcon },
          { value: 'tree', label: 'Tree', Icon: CategoryTreeIcon },
        ] as const
      ).map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={`${label} view`}
          aria-pressed={view === value}
          onClick={() => onChange(value)}
          className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs ${categoryFocus} ${view === value ? 'bg-white font-medium text-[#0077b6] shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Icon aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
