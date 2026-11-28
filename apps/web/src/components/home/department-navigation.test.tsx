import { act, fireEvent, render, screen } from '@testing-library/react';
import { DepartmentNavigation } from './department-navigation';

const categories = [
  { id: 'electronics', name: 'Electronics', slug: 'electronics', parentId: null },
  { id: 'computers', name: 'Computers', slug: 'computers', parentId: 'electronics' },
  { id: 'laptops', name: 'Laptops', slug: 'laptops', parentId: 'computers' },
  { id: 'chargers', name: 'Chargers', slug: 'chargers', parentId: 'electronics' },
  {
    id: 'hidden-charger',
    name: 'Hidden charger',
    slug: 'hidden-charger',
    parentId: 'chargers',
    isActive: false,
  },
  { id: 'fashion', name: 'Fashion', slug: 'fashion', parentId: null },
  { id: 'hidden', name: 'Hidden category', slug: 'hidden', parentId: null, isActive: false },
  { id: 'hidden-child', name: 'Hidden descendant', slug: 'hidden-child', parentId: 'hidden' },
];

it('browses the real hierarchy and returns keyboard focus to the department trigger', () => {
  render(<DepartmentNavigation categories={categories} />);
  const trigger = screen.getByRole('button', { name: 'Electronics' });
  fireEvent.click(trigger);
  expect(screen.queryByRole('link', { name: 'Laptops' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Open Computers categories' }));
  expect(screen.getByRole('link', { name: 'Laptops' })).toHaveAttribute(
    'href',
    '/shop?category=laptops',
  );
  expect(screen.getByRole('link', { name: 'View all Electronics' })).toHaveAttribute(
    'href',
    '/shop?category=electronics',
  );
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(trigger).toHaveFocus();
});

it('shows every visible root without an All categories control and excludes hidden branches', () => {
  render(<DepartmentNavigation categories={categories} />);
  expect(screen.getByRole('button', { name: 'Electronics' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Fashion' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'All categories' })).not.toBeInTheDocument();
  expect(screen.queryByText('Hidden category')).not.toBeInTheDocument();
  expect(screen.queryByText('Hidden descendant')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Electronics' }));
  fireEvent.pointerDown(document.body);
  expect(screen.getByRole('button', { name: 'Electronics' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
});

it('shows arrows only for categories with visible children, including nested levels', () => {
  render(<DepartmentNavigation categories={categories} />);
  expect(screen.getByRole('link', { name: 'Fashion' }).querySelector('svg')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Electronics' }));
  const computers = screen.getByRole('button', { name: 'Open Computers categories' });
  expect(computers.querySelector('svg')).not.toBeNull();
  fireEvent.click(computers);
  expect(screen.getByRole('link', { name: 'Laptops' }).querySelector('svg')).toBeNull();
  expect(screen.getByRole('link', { name: 'Chargers' }).querySelector('svg')).toBeNull();
});

beforeAll(() => {
  Object.defineProperty(window, 'PointerEvent', {
    configurable: true,
    value: class extends MouseEvent {
      pointerType: string;
      constructor(type: string, options: PointerEventInit = {}) {
        super(type, options);
        this.pointerType = options.pointerType ?? 'mouse';
      }
    },
  });
});

it('opens on deliberate mouse hover and closes after leaving the navigation', () => {
  jest.useFakeTimers();
  render(<DepartmentNavigation categories={categories} />);
  const trigger = screen.getByRole('button', { name: 'Electronics' });
  fireEvent.pointerEnter(trigger, { pointerType: 'mouse' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  act(() => jest.advanceTimersByTime(150));
  expect(screen.queryByRole('link', { name: 'Laptops' })).not.toBeInTheDocument();
  fireEvent.pointerEnter(screen.getByRole('button', { name: 'Open Computers categories' }), {
    pointerType: 'mouse',
  });
  act(() => jest.advanceTimersByTime(150));
  expect(screen.getByRole('link', { name: 'Laptops' })).toBeInTheDocument();
  fireEvent.pointerLeave(screen.getByRole('navigation').parentElement!, { pointerType: 'mouse' });
  act(() => jest.advanceTimersByTime(170));
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  jest.useRealTimers();
});

it('does not open while touch-scrolling and opens immediately on a tap', () => {
  jest.useFakeTimers();
  render(<DepartmentNavigation categories={categories} />);
  const trigger = screen.getByRole('button', { name: 'Electronics' });
  fireEvent.pointerEnter(trigger, { pointerType: 'touch' });
  act(() => jest.advanceTimersByTime(200));
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('button', { name: 'Open Computers categories' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Laptops' })).not.toBeInTheDocument();
  jest.useRealTimers();
});

it('moves keyboard focus into the dropdown with Arrow Down and returns it with Escape', () => {
  render(<DepartmentNavigation categories={categories} />);
  const trigger = screen.getByRole('button', { name: 'Electronics' });
  trigger.focus();
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  expect(screen.getByRole('link', { name: 'Chargers' })).toHaveFocus();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(trigger).toHaveFocus();
});

it('anchors a submenu to the selected row without adding a repeated category heading', () => {
  render(<DepartmentNavigation categories={categories} />);
  fireEvent.click(screen.getByRole('button', { name: 'Electronics' }));
  const column = screen.getByLabelText('Electronics categories');
  const row = screen.getByRole('button', { name: 'Open Computers categories' });
  jest.spyOn(column, 'getBoundingClientRect').mockReturnValue({ top: 200 } as DOMRect);
  jest.spyOn(row, 'getBoundingClientRect').mockReturnValue({ top: 276 } as DOMRect);
  fireEvent.click(row);
  expect(screen.getByLabelText('Computers categories')).toHaveStyle({ top: '76px' });
  expect(screen.queryByRole('heading', { name: 'Electronics' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'View all Computers' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Laptops' })).toHaveFocus();
  fireEvent.keyDown(screen.getByRole('link', { name: 'Laptops' }), { key: 'ArrowLeft' });
  expect(screen.queryByRole('link', { name: 'Laptops' })).not.toBeInTheDocument();
  expect(row).toHaveFocus();
});
