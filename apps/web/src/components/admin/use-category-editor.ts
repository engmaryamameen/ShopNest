'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { categoryOptions, type CategoryNode } from '@/lib/category-tree';
import { indexCategories } from './category-workspace-model';

export type CategoryEditorProps = {
  categories: CategoryNode[];
  category: CategoryNode | null;
  initialParent?: string;
  focusParent?: boolean;
  onClose: () => void;
  onSaved: (category: CategoryNode, created: boolean) => void;
};
export function useCategoryEditor({
  categories,
  category,
  initialParent = '',
  focusParent = false,
  onSaved,
}: CategoryEditorProps) {
  const initial = {
    name: category?.name ?? '',
    parentId: category?.parentId ?? initialParent,
    imageUrl: category?.imageUrl ?? '',
    isActive: category?.isActive !== false,
    slug: category?.slug ?? '',
    position: String(category?.position ?? 0),
  };
  const [form, setForm] = useState(initial);
  const [custom, setCustom] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [error, setError] = useState<{ message: string; version: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const uploadButton = useRef<HTMLButtonElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const formId = useId();
  useEffect(() => {
    if (focusParent) document.getElementById(`${formId}-parent`)?.focus();
    else nameInput.current?.focus();
  }, [focusParent, formId]);
  const settingsId = useId();
  const busy = uploading || saving;
  const dirty =
    form.name !== initial.name ||
    form.parentId !== initial.parentId ||
    form.imageUrl !== initial.imageUrl ||
    form.isActive !== initial.isActive ||
    (custom && (form.slug !== initial.slug || form.position !== initial.position));
  const tree = useMemo(() => indexCategories(categories), [categories]);
  const categoryId = category?.id;
  const parentOptions = useMemo(
    () =>
      categoryOptions(categories, true).filter(
        (item) =>
          !categoryId || !tree.lineage.get(item.id)?.some((ancestor) => ancestor.id === categoryId),
      ),
    [categories, categoryId, tree],
  );
  const parent = tree.byId.get(form.parentId);
  const parentHidden =
    parent && tree.lineage.get(parent.id)?.some((item) => item.isActive === false);
  function notify(message: string) {
    setError((current) => ({ message, version: (current?.version ?? 0) + 1 }));
  }
  function requestClose() {
    if (busy) return;
    if (dirty) setDiscard(true);
    else setClosing(true);
  }
  async function upload(file?: File) {
    if (!file || busy) return;
    if (input.current) input.current.value = '';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Choose an image smaller than 5 MB.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const result = await api.uploadMedia(file);
      setForm((current) => ({ ...current, imageUrl: result.url }));
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not upload this image. Try again.');
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const name = form.name.trim();
    if (name.length < 2 || name.length > 80) {
      notify('Enter a category name between 2 and 80 characters.');
      nameInput.current?.focus();
      return;
    }
    if (!form.parentId && form.isActive && !form.imageUrl) {
      notify('Add an image before making this main category active.');
      uploadButton.current?.focus();
      return;
    }
    if (
      custom &&
      (!form.position.trim() ||
        !Number.isInteger(Number(form.position)) ||
        Number(form.position) < 0)
    ) {
      notify('Display order must be a whole number of 0 or higher.');
      return;
    }
    if (
      custom &&
      ((!!category && !form.slug) ||
        (form.slug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug) || form.slug.length > 80)))
    ) {
      notify('Use up to 80 lowercase letters, numbers and hyphens for the URL handle.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const common = {
        name,
        isActive: form.isActive,
        ...(custom
          ? { position: Number(form.position), ...(form.slug ? { slug: form.slug } : {}) }
          : {}),
      };
      const saved = category
        ? await api.adminUpdateCategory(category.id, {
            ...common,
            parentId: form.parentId || null,
            ...(form.imageUrl !== initial.imageUrl ? { imageUrl: form.imageUrl || null } : {}),
          })
        : await api.adminCreateCategory({
            ...common,
            ...(form.parentId ? { parentId: form.parentId } : {}),
            ...(form.imageUrl ? { imageUrl: form.imageUrl } : {}),
            ...(!custom
              ? {
                  position:
                    Math.max(
                      -1,
                      ...categories
                        .filter((item) => (item.parentId ?? '') === form.parentId)
                        .map((item) => item.position ?? 0),
                    ) + 1,
                }
              : {}),
          });
      onSaved(saved, !category);
      setClosing(true);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not save this category. Try again.');
    } finally {
      setSaving(false);
    }
  }

  return {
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
    keepEditing: () => setDiscard(false),
    discardChanges: () => {
      setDiscard(false);
      setClosing(true);
    },
  };
}
