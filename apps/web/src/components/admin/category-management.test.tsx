import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AdminCategoryList } from './admin-category-list';
import { CategoryEditor } from './category-editor';
import { ToastProvider } from '@/components/ui/toast';
import { api } from '@/lib/api';
import type { CategoryNode } from '@/lib/category-tree';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), replace: jest.fn() }),
}));
jest.mock('./product-details-drawer.module.css', () => ({}));
jest.mock('@/lib/api', () => ({
  api: {
    adminCreateCategory: jest.fn(),
    adminUpdateCategory: jest.fn(),
    adminDeleteCategory: jest.fn(),
    adminReorderCategories: jest.fn(),
    uploadMedia: jest.fn(),
  },
}));
const root = {
  id: 'root',
  name: 'Electronics',
  slug: 'electronics',
  parentId: null,
  position: 0,
  isActive: true,
  imageUrl: 'https://images.example.com/electronics.png',
};
const child = {
  id: 'child',
  name: 'Computers',
  slug: 'computers',
  parentId: 'root',
  position: 0,
  isActive: true,
  imageUrl: 'https://images.example.com/computers.png',
};
const leaf = {
  id: 'leaf',
  name: 'Laptops',
  slug: 'laptops',
  parentId: 'child',
  position: 0,
  isActive: true,
  imageUrl: null,
};
const sibling = {
  id: 'sibling',
  name: 'Phones',
  slug: 'phones',
  parentId: 'root',
  position: 1,
  isActive: true,
  imageUrl: null,
};
const categories = [root, child, leaf, sibling];
beforeAll(() => {
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
});
beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  localStorage.setItem('shopnest.admin.categories.view', 'tree');
});
function setup(items: CategoryNode[] = categories, initialCategoryId?: string) {
  return render(
    <ToastProvider>
      <AdminCategoryList categories={items} initialCategoryId={initialCategoryId} />
    </ToastProvider>,
  );
}
function editor(category: CategoryNode | null = child) {
  return render(
    <ToastProvider>
      <CategoryEditor
        categories={categories}
        category={category}
        onClose={jest.fn()}
        onSaved={jest.fn()}
      />
    </ToastProvider>,
  );
}

function filterCategories(label: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Category filters' }));
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Show categories' })).getByRole('button', {
      name: label,
    }),
  );
}

it('opens a main category by default, drills through descendants and keeps active badges out of the browser', () => {
  setup();
  expect(screen.getByRole('heading', { name: 'Categories', level: 1 })).toHaveClass('text-2xl');
  const subcategories = within(screen.getByRole('list', { name: 'Subcategories' }));
  expect(subcategories.getByRole('button', { name: 'Expand Computers' })).toBeInTheDocument();
  expect(subcategories.queryByRole('button', { name: 'Edit Laptops' })).not.toBeInTheDocument();
  expect(screen.queryByText('Active', { exact: true })).not.toBeInTheDocument();
  fireEvent.click(subcategories.getByRole('button', { name: 'Expand Computers' }));
  expect(
    within(screen.getByRole('list', { name: 'Subcategories' })).getByRole('button', {
      name: 'Edit Laptops',
    }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Collapse Computers' }));
  expect(screen.getByRole('button', { name: 'Edit Phones' })).toBeInTheDocument();
});
it('opens a deep category selection from global search with its ancestors expanded', () => {
  setup(categories, 'leaf');
  expect(screen.getByRole('heading', { name: 'Electronics' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Collapse Computers' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Edit Laptops' })).toBeInTheDocument();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
});
it('shows inherited hidden visibility and filters it consistently', () => {
  setup([{ ...root, isActive: false }, child, leaf, sibling]);
  expect(screen.getAllByText('Parent hidden').length).toBeGreaterThan(0);
  filterCategories('Visible categories');
  expect(screen.getByText('No matching categories')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(screen.getByRole('button', { name: 'Expand Computers' })).toBeInTheDocument();
});
it('excludes the edited category and all descendants from a searchable parent picker', () => {
  editor(child);
  fireEvent.click(screen.getByRole('button', { name: 'Parent category' }));
  expect(screen.queryByRole('option', { name: 'Electronics → Computers' })).not.toBeInTheDocument();
  expect(
    screen.queryByRole('option', { name: 'Electronics → Computers → Laptops' }),
  ).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', { name: 'Search options' }), {
    target: { value: 'phones' },
  });
  expect(screen.getAllByRole('option')).toHaveLength(1);
  fireEvent.click(screen.getByRole('option', { name: 'Electronics → Phones' }));
  expect(screen.getByRole('button', { name: 'Parent category' })).toHaveFocus();
});
it('blocks an active main category without an image and permits creating it hidden', async () => {
  editor(null);
  fireEvent.change(screen.getByRole('textbox', { name: 'Category name' }), {
    target: { value: 'New department' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Create category' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Add an image');
  expect(api.adminCreateCategory).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('switch', { name: 'Active in store' }));
  jest
    .mocked(api.adminCreateCategory)
    .mockResolvedValue({ ...root, id: 'new', name: 'New department', isActive: false } as never);
  fireEvent.click(screen.getByRole('button', { name: 'Create category' }));
  await waitFor(() =>
    expect(api.adminCreateCategory).toHaveBeenCalledWith({
      name: 'New department',
      isActive: false,
      position: 1,
    }),
  );
});
it('keeps category links stable on rename and sends an explicit null when removing an optional image', async () => {
  editor(child);
  jest
    .mocked(api.adminUpdateCategory)
    .mockResolvedValue({ ...child, name: 'Computing', imageUrl: null } as never);
  fireEvent.change(screen.getByRole('textbox', { name: 'Category name' }), {
    target: { value: 'Computing' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() =>
    expect(api.adminUpdateCategory).toHaveBeenCalledWith('child', {
      name: 'Computing',
      isActive: true,
      parentId: 'root',
      imageUrl: null,
    }),
  );
});
it('validates upload type and size, previews an uploaded image, and preserves input after a failed save', async () => {
  editor(leaf);
  const input = screen.getByLabelText('Upload category image');
  fireEvent.change(input, {
    target: { files: [new File(['pdf'], 'test.pdf', { type: 'application/pdf' })] },
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('JPG, PNG or WebP');
  expect(api.uploadMedia).not.toHaveBeenCalled();
  const huge = new File(['x'], 'huge.png', { type: 'image/png' });
  Object.defineProperty(huge, 'size', { value: 6 * 1024 * 1024 });
  fireEvent.change(input, { target: { files: [huge] } });
  expect(await screen.findByRole('alert')).toHaveTextContent('smaller than 5 MB');
  jest
    .mocked(api.uploadMedia)
    .mockResolvedValue({ url: 'https://images.example.com/new.png' } as never);
  fireEvent.change(input, {
    target: { files: [new File(['png'], 'new.png', { type: 'image/png' })] },
  });
  await screen.findByRole('button', { name: 'Replace image' });
  jest.mocked(api.adminUpdateCategory).mockRejectedValueOnce(new Error('Connection unavailable.'));
  fireEvent.change(screen.getByRole('textbox', { name: 'Category name' }), {
    target: { value: 'Portable computers' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Connection unavailable.');
  expect(screen.getByRole('textbox', { name: 'Category name' })).toHaveValue('Portable computers');
  expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();
});
it('ignores file picker cancellation and checks for unsaved changes before closing', async () => {
  editor(child);
  fireEvent(screen.getByLabelText('Upload category image'), new Event('cancel', { bubbles: true }));
  expect(screen.getByRole('dialog', { name: 'Edit category' })).toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', { name: 'Category name' }), {
    target: { value: 'Updated' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Close category editor' }));
  expect(screen.getByRole('dialog', { name: 'Discard your changes?' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
  expect(screen.queryByRole('dialog', { name: 'Discard your changes?' })).not.toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Category name' })).toHaveValue('Updated');
});
it('blocks deleting a parent with subcategories', async () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Actions for Electronics' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete category' }));
  const dialog = screen.getByRole('dialog', { name: 'Delete category?' });
  expect(within(dialog).getByRole('button', { name: 'Delete category' })).toBeDisabled();
  expect(dialog).toHaveTextContent('subcategories to another parent');
});

it('presents a delete dependency error without closing the dialog or losing the category', async () => {
  setup();
  jest
    .mocked(api.adminDeleteCategory)
    .mockRejectedValueOnce(new Error('This category still has 3 products.'));
  fireEvent.click(screen.getByRole('button', { name: 'Actions for Phones' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete category' }));
  fireEvent.click(
    within(screen.getByRole('dialog', { name: 'Delete category?' })).getByRole('button', {
      name: 'Delete category',
    }),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('This category still has 3 products.');
  expect(screen.getByRole('dialog', { name: 'Delete category?' })).toBeInTheDocument();
});
it('shows a useful empty catalog state', () => {
  setup([]);
  expect(screen.getByText('Start organizing your catalog')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Add category' }).length).toBeGreaterThan(0);
});

it('updates visibility through actions and makes a hidden parent override its descendants', async () => {
  setup();
  jest.mocked(api.adminUpdateCategory).mockResolvedValueOnce({ ...root, isActive: false } as never);
  fireEvent.click(screen.getByRole('button', { name: 'Actions for Electronics' }));
  fireEvent.click(screen.getByRole('button', { name: 'Hide from storefront' }));
  await waitFor(() =>
    expect(api.adminUpdateCategory).toHaveBeenCalledWith('root', { isActive: false }),
  );
  expect((await screen.findAllByText('Hidden from storefront')).length).toBeGreaterThan(1);
  expect(
    within(document.getElementById('category-row-sibling')!).getByText('Parent hidden'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('switch')).not.toBeInTheDocument();
});

it('retains ancestor context for matching hidden descendants and allows collapsing filtered branches', () => {
  setup([root, child, { ...leaf, isActive: false }, sibling]);
  filterCategories('Hidden categories');
  expect(screen.getByRole('button', { name: 'Collapse Computers' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Edit Laptops' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Collapse Computers' }));
  expect(screen.queryByRole('button', { name: 'Edit Laptops' })).not.toBeInTheDocument();
});

it('persists a complete sibling ordering from the action menu and keeps existing descendants', async () => {
  setup();
  jest.mocked(api.adminReorderCategories).mockResolvedValue([
    { ...sibling, position: 0 },
    { ...child, position: 1 },
  ] as never);
  fireEvent.click(screen.getByRole('button', { name: 'Actions for Phones' }));
  fireEvent.click(screen.getByRole('button', { name: 'Move up' }));
  await waitFor(() =>
    expect(api.adminReorderCategories).toHaveBeenCalledWith({
      parentId: 'root',
      categoryIds: ['sibling', 'child'],
    }),
  );
  const rows = within(screen.getByRole('list', { name: 'Subcategories' })).getAllByRole('listitem');
  expect(rows[0]).toHaveTextContent('Phones');
  fireEvent.click(screen.getByRole('button', { name: 'Expand Computers' }));
  expect(screen.getByRole('button', { name: 'Edit Laptops' })).toBeInTheDocument();
});

it('supports dragging siblings while preventing cross-parent reordering', async () => {
  setup();
  jest.mocked(api.adminReorderCategories).mockResolvedValue([
    { ...sibling, position: 0 },
    { ...child, position: 1 },
  ] as never);
  const transfer = {
    effectAllowed: '',
    dropEffect: '',
    setData: jest.fn(),
    getData: jest.fn().mockReturnValue('sibling'),
  };
  fireEvent.dragStart(screen.getByRole('button', { name: 'Drag to reorder Phones' }), {
    dataTransfer: transfer,
  });
  fireEvent.dragOver(document.getElementById('category-row-child')!.firstElementChild!, {
    dataTransfer: transfer,
  });
  fireEvent.drop(document.getElementById('category-row-child')!.firstElementChild!, {
    dataTransfer: transfer,
  });
  await waitFor(() => expect(api.adminReorderCategories).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Expand Computers' }));
  fireEvent.dragStart(screen.getByRole('button', { name: 'Drag to reorder Phones' }), {
    dataTransfer: transfer,
  });
  fireEvent.drop(document.getElementById('category-row-leaf')!.firstElementChild!, {
    dataTransfer: transfer,
  });
  expect(api.adminReorderCategories).toHaveBeenCalledTimes(1);
});

it('keeps the previous order when persistence fails', async () => {
  setup();
  jest
    .mocked(api.adminReorderCategories)
    .mockRejectedValueOnce(new Error('Connection unavailable.'));
  fireEvent.click(screen.getByRole('button', { name: 'Actions for Phones' }));
  fireEvent.click(screen.getByRole('button', { name: 'Move up' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Connection unavailable.');
  const rows = within(screen.getByRole('list', { name: 'Subcategories' })).getAllByRole('listitem');
  expect(rows[0]).toHaveTextContent('Computers');
});

it('defaults to a visual grid, remembers the chosen view, and keeps category search out of the page', () => {
  localStorage.clear();
  setup();
  expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Manage Computers' })).toBeInTheDocument();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Tree view' }));
  expect(localStorage.getItem('shopnest.admin.categories.view')).toBe('tree');
  expect(screen.getByRole('list', { name: 'Subcategories' })).toBeInTheDocument();
});

it('keeps the selected main category out of its child results when workspace filters change', () => {
  setup();
  filterCategories('Visible categories');
  const list = within(screen.getByRole('list', { name: 'Subcategories' }));
  expect(list.queryByRole('button', { name: 'Expand Electronics' })).not.toBeInTheDocument();
  expect(list.queryByRole('button', { name: 'Collapse Electronics' })).not.toBeInTheDocument();
  expect(list.getByRole('button', { name: 'Expand Computers' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Electronics' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Category filters' }));
  expect(
    within(screen.getByRole('group', { name: 'Show categories' })).getByRole('button', {
      name: 'Visible categories',
    }),
  ).toHaveAttribute('aria-pressed', 'true');
});

it('counts products across descendants and never classifies a populated parent as empty', () => {
  setup([
    { ...root, directProductCount: 0 },
    { ...child, directProductCount: 2 },
    { ...leaf, directProductCount: 3 },
    { ...sibling, directProductCount: 0 },
  ]);
  expect(
    screen.getByLabelText('5 products in Computers, including subcategories'),
  ).toBeInTheDocument();
  expect(screen.getByText('Empty categories').nextElementSibling).toHaveTextContent('1');
  filterCategories('Empty categories');
  expect(screen.queryByRole('button', { name: 'Expand Computers' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Edit Phones' })).toBeInTheDocument();
});

it('restores direct editing and preserves category context when browsing the grid', () => {
  localStorage.clear();
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Manage Computers' }));
  expect(screen.getByRole('heading', { name: 'Computers' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Edit Laptops' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit Computers' }));
  expect(screen.getByRole('dialog', { name: 'Edit category' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Category name' })).toHaveValue('Computers');
});

it('sorts siblings alphabetically and disables display reordering in that sort', () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Sort categories' }));
  fireEvent.click(screen.getByRole('option', { name: 'Name: Z–A' }));
  const list = within(screen.getByRole('list', { name: 'Subcategories' }));
  expect(list.getAllByRole('listitem')[0]).toHaveTextContent('Phones');
  fireEvent.click(screen.getByRole('button', { name: 'Actions for Phones' }));
  expect(screen.getByRole('button', { name: 'Move up' })).toBeDisabled();
  expect(api.adminReorderCategories).not.toHaveBeenCalled();
});

it('opens a global search target in the expanded tree without changing the saved grid preference', () => {
  localStorage.setItem('shopnest.admin.categories.view', 'grid');
  setup(categories, 'leaf');
  expect(screen.getByRole('button', { name: 'Tree view' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Collapse Computers' })).toBeInTheDocument();
  expect(localStorage.getItem('shopnest.admin.categories.view')).toBe('grid');
});

it('keeps summary cards static and exposes filtering only through the workspace toolbar', () => {
  setup();
  const summary = screen.getByLabelText('Category summary');
  expect(within(summary).queryByRole('button')).not.toBeInTheDocument();
  expect(summary.querySelector('[aria-pressed]')).toBeNull();
  fireEvent.click(within(summary).getByText('Empty categories'));
  expect(screen.getByRole('button', { name: 'Expand Computers' })).toBeInTheDocument();
  expect(screen.queryByText(/Selected filter:/)).not.toBeInTheDocument();
});
