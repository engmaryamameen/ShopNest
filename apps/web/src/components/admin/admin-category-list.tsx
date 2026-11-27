'use client';

import type { CategoryNode } from '@/lib/category-tree';
import { AdminPageHeader } from '@/components/ui/admin-form';
import { ToastMessage } from '@/components/ui/toast';
import { MainCategoryNavigation } from './category-browser-items';
import { CategoryEditor } from './category-editor';
import { CategoryDeleteDialog } from './category-delete-dialog';
import { CategoryWorkspacePanel } from './category-workspace-panel';
import { CategoryWorkspaceOverview } from './category-workspace-overview';
import { CategoryGrid } from './category-grid';
import { CategoryCollectionHeader } from './category-collection-header';
import { CategoryToolbar } from './category-toolbar';
import { useCategoryWorkspace } from './use-category-workspace';

export function AdminCategoryList({
  categories,
  initialCategoryId,
}: {
  categories: CategoryNode[];
  initialCategoryId?: string;
}) {
  const workspace = useCategoryWorkspace(categories, initialCategoryId);
  const { editor, notice, deleting } = workspace;
  return (
    <section aria-label="Category management">
      <div className="flex items-start justify-between gap-4">
        <AdminPageHeader
          title="Categories"
          description="Build and organize your storefront collections."
        />
        <button
          type="button"
          className="shopnest-primary inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-4 text-sm font-medium"
          onClick={() => workspace.add()}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          Add category
        </button>
      </div>
      {notice && !(deleting && notice.tone === 'error') && (
        <ToastMessage
          key={notice.version}
          title={notice.title}
          message={notice.message}
          tone={notice.tone}
        />
      )}
      <CategoryWorkspaceOverview workspace={workspace} />
      <div className="grid rounded-xl bg-white shadow-[0_2px_14px_rgb(15_23_42_/_7%)] lg:grid-cols-[288px_minmax(0,1fr)]">
        <MainCategoryNavigation
          roots={workspace.sortCategories(workspace.tree.roots)}
          selectedId={workspace.selected?.id}
          counts={workspace.counts}
          onNavigate={workspace.navigate}
          drag={workspace.drag}
          pending={workspace.pending}
          canReorder={workspace.sort === 'display'}
        />
        <div className="min-w-0">
          {workspace.currentCategory && (
            <CategoryCollectionHeader category={workspace.currentCategory} workspace={workspace} />
          )}
          <CategoryToolbar workspace={workspace} />
          {workspace.view === 'grid' ? (
            <div className="p-4 sm:p-5">
              <CategoryGrid workspace={workspace} />
            </div>
          ) : (
            <CategoryWorkspacePanel workspace={workspace} />
          )}
        </div>
      </div>
      {editor && (
        <CategoryEditor
          key={editor.category?.id ?? `new-${editor.parent}`}
          categories={workspace.items}
          category={editor.category}
          initialParent={editor.parent}
          focusParent={editor.focusParent}
          onClose={workspace.closeEditor}
          onSaved={workspace.saved}
        />
      )}
      <CategoryDeleteDialog workspace={workspace} />
    </section>
  );
}
