'use client';

import { AdminInput, AdminSelect, AdminSwitch } from '@/components/ui/admin-form';
import { AdminReveal } from '@/components/ui/admin-reveal';
import { ToastMessage } from '@/components/ui/toast';
import { FolderIcon } from '@/components/ui/icons/folder-icon';
import { CategoryDialog } from './category-dialog';
import { categoryButton } from './category-workspace.styles';
import { CategoryThumbnail } from './category-thumbnail';
import { useCategoryEditor, type CategoryEditorProps } from './use-category-editor';

export function CategoryEditor(props: CategoryEditorProps) {
  const { category, onClose } = props;
  const {
    form,
    setForm,
    custom,
    setCustom,
    uploading,
    saving,
    closing,
    discard,
    error,
    input,
    uploadButton,
    nameInput,
    formId,
    settingsId,
    busy,
    dirty,
    parentOptions,
    parent,
    parentHidden,
    requestClose,
    upload,
    save,
    keepEditing,
    discardChanges,
  } = useCategoryEditor(props);
  return (
    <CategoryDialog
      panel
      title={category ? 'Edit category' : 'New category'}
      subtitle={category?.name ?? (parent ? `Under ${parent.name}` : 'Main category')}
      onClose={onClose}
      onRequestClose={requestClose}
      closing={closing}
      busy={busy}
      footer={
        <>
          <button type="button" disabled={busy} onClick={requestClose} className={categoryButton}>
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={busy || (!!category && !dirty)}
            className="shopnest-primary min-h-10 rounded-lg px-5 text-sm font-medium"
          >
            {saving ? 'Saving…' : category ? 'Save changes' : 'Create category'}
          </button>
        </>
      }
    >
      {error && (
        <ToastMessage
          key={error.version}
          title="Category needs attention"
          message={error.message}
        />
      )}
      {uploading && (
        <ToastMessage
          title="Uploading category image"
          message="Your image will appear here when it’s ready."
          tone="info"
          duration={null}
        />
      )}
      <form id={formId} onSubmit={save} noValidate className="flex-1 p-6">
        <fieldset disabled={busy} className="min-w-0 space-y-7 disabled:opacity-70">
          <section className="space-y-5" aria-label="Category details">
            <div className="space-y-2">
              <label htmlFor={`${formId}-name`} className="block text-sm font-medium text-gray-700">
                Category name
              </label>
              <AdminInput
                ref={nameInput}
                id={`${formId}-name`}
                autoFocus
                required
                minLength={2}
                maxLength={80}
                placeholder="e.g. Home & living"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor={`${formId}-parent`}
                className="block text-sm font-medium text-gray-700"
              >
                Parent category
              </label>
              <AdminSelect
                id={`${formId}-parent`}
                searchable
                value={form.parentId}
                onChange={(parentId) => setForm({ ...form, parentId })}
                options={[
                  { value: '', label: 'None — main category' },
                  ...parentOptions.map((item) => ({
                    value: item.id,
                    label: `${item.path}${item.isActive === false ? ' (hidden)' : ''}`,
                  })),
                ]}
              />
              <p className="text-xs leading-5 text-gray-500">
                Choose a parent to create a subcategory.
              </p>
            </div>
          </section>
          <section aria-label="Category image" className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-sm font-medium text-gray-700">Category image</h3>
              <span className="text-xs text-gray-500">
                {form.parentId ? 'Optional' : 'Required when active'}
              </span>
            </div>
            <input
              ref={input}
              type="file"
              tabIndex={-1}
              aria-label="Upload category image"
              className="hidden"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => void upload(event.target.files?.[0])}
            />
            <div
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void upload(event.dataTransfer.files[0]);
              }}
            >
              {form.imageUrl ? (
                <div className="flex flex-wrap items-center gap-5 rounded-xl border border-[#e1e7ec] p-4">
                  <CategoryThumbnail url={form.imageUrl} className="size-36" />
                  <div className="min-w-0 flex-1 space-y-3">
                    <p className="text-sm font-medium text-gray-800">
                      {uploading ? 'Uploading image…' : 'Current image'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        ref={uploadButton}
                        type="button"
                        className={categoryButton}
                        onClick={() => input.current?.click()}
                      >
                        Replace image
                      </button>
                      <button
                        type="button"
                        className="min-h-10 rounded-lg px-2 text-sm text-slate-500 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-[#0077b6]"
                        onClick={() => setForm({ ...form, imageUrl: '' })}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  ref={uploadButton}
                  type="button"
                  onClick={() => input.current?.click()}
                  className="flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#cbd5df] bg-white px-4 py-5 text-sm text-[#0077b6] transition-colors hover:border-[#0077b6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077b6]"
                >
                  <FolderIcon className="mb-1 size-8 text-slate-400" />
                  <span className="font-medium">
                    {uploading ? 'Uploading image…' : 'Upload image'}
                  </span>
                  <span className="text-xs text-slate-500">or drag and drop it here</span>
                </button>
              )}
            </div>
            <p className="text-xs leading-5 text-gray-500">
              JPG, PNG or WebP · Up to 5 MB. Square images work best.
            </p>
          </section>
          <section className="border-t border-[#e8ecf0] pt-5">
            <AdminSwitch
              variant="setting"
              label="Active in store"
              checked={form.isActive}
              onChange={(isActive) => setForm({ ...form, isActive })}
              description={
                parentHidden
                  ? 'This parent is hidden. Activate the parent to show this category in your store.'
                  : 'Hiding a category also hides its subcategories from store navigation.'
              }
            />
          </section>
          <section className="border-t border-[#e8ecf0] pt-5">
            <AdminSwitch
              variant="setting"
              label="Customize link and order"
              checked={custom}
              onChange={setCustom}
              controls={settingsId}
              description={
                category
                  ? 'Your current link and display order are kept by default.'
                  : 'By default, the link is generated and this category is added last.'
              }
            />
            <AdminReveal open={custom} id={settingsId}>
              <div className="space-y-5 pt-5">
                <div className="space-y-2">
                  <label
                    htmlFor={`${formId}-slug`}
                    className="block text-sm font-medium text-gray-700"
                  >
                    URL handle
                  </label>
                  <AdminInput
                    id={`${formId}-slug`}
                    maxLength={80}
                    placeholder="Generated from category name"
                    value={form.slug}
                    onChange={(event) => setForm({ ...form, slug: event.target.value })}
                  />
                  <p className="text-xs leading-5 text-gray-500">
                    {category
                      ? 'Changing this updates the category’s store link.'
                      : 'Use lowercase letters, numbers and hyphens.'}
                  </p>
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor={`${formId}-position`}
                    className="block text-sm font-medium text-gray-700"
                  >
                    Display order
                  </label>
                  <AdminInput
                    id={`${formId}-position`}
                    type="number"
                    min={0}
                    step={1}
                    value={form.position}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        position: event.target.value,
                      })
                    }
                  />
                  <p className="text-xs leading-5 text-gray-500">
                    Lower numbers appear first within the same parent category.
                  </p>
                </div>
              </div>
            </AdminReveal>
          </section>
        </fieldset>
      </form>
      {discard && (
        <CategoryDialog
          title="Discard your changes?"
          onClose={keepEditing}
          footer={
            <>
              <button type="button" className={categoryButton} onClick={keepEditing}>
                Keep editing
              </button>
              <button
                type="button"
                className="shopnest-primary min-h-10 rounded-lg px-4 text-sm font-medium"
                onClick={discardChanges}
              >
                Discard changes
              </button>
            </>
          }
        >
          <p className="px-6 py-5 text-sm leading-6 text-gray-600">
            Your category has unsaved changes. Close without saving them?
          </p>
        </CategoryDialog>
      )}
    </CategoryDialog>
  );
}
