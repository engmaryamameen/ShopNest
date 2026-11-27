'use client';

import { ToastMessage } from '@/components/ui/toast';
import { CategoryDialog } from './category-dialog';
import { categoryButton } from './category-workspace.styles';
import type { CategoryWorkspace } from './use-category-workspace';

export function CategoryDeleteDialog({ workspace: w }: { workspace: CategoryWorkspace }) {
  const category = w.deleting;
  if (!category) return null;
  const childCount = w.counts.get(category.id) ?? 0;
  return (
    <CategoryDialog
      title="Delete category?"
      subtitle={category.name}
      onClose={w.finishDelete}
      closing={w.deleteClosing}
      busy={w.deletePending}
      footer={
        <>
          <button
            type="button"
            className={categoryButton}
            disabled={w.deletePending}
            onClick={w.cancelDelete}
          >
            Keep category
          </button>
          <button
            type="button"
            disabled={w.deletePending || childCount > 0}
            onClick={() => void w.remove()}
            className="min-h-10 rounded-lg bg-red-700 px-4 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-40"
          >
            {w.deletePending ? 'Deleting…' : 'Delete category'}
          </button>
        </>
      }
    >
      <p className="px-6 py-5 text-sm leading-6 text-slate-600">
        {childCount
          ? `Move its ${childCount} subcategories to another parent before deleting this category.`
          : 'This cannot be undone. Categories used by products or import mappings must be reassigned before deletion.'}
      </p>
      {w.notice?.tone === 'error' && (
        <ToastMessage key={w.notice.version} title={w.notice.title} message={w.notice.message} />
      )}
    </CategoryDialog>
  );
}
