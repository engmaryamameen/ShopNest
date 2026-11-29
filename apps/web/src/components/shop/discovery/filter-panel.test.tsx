import { fireEvent, render, screen } from '@testing-library/react';
import { FilterPanel } from './filter-panel';

const brands = [{ name: 'Acme', slug: 'acme' }];
const vendors = [{ name: 'First seller', slug: 'first' }, { name: 'Second seller', slug: 'second' }];

test('seller checkboxes preserve multiple selections and can be removed', () => {
  const update = jest.fn();
  const props = { brands, vendors, maxPriceCents: 50000, update, clear: jest.fn(), count: 1 };
  const { rerender } = render(<FilterPanel {...props} query={{ vendor: 'first' }} />);
  fireEvent.click(screen.getByRole('checkbox', { name: 'Second seller' }));
  expect(update).toHaveBeenLastCalledWith({ vendor: 'first,second' });
  rerender(<FilterPanel {...props} query={{ vendor: 'first,second' }} />);
  fireEvent.click(screen.getByRole('checkbox', { name: 'First seller' }));
  expect(update).toHaveBeenLastCalledWith({ vendor: 'second' });
});

test('range updates prices without an apply button and sections expand', () => {
  jest.useFakeTimers();
  const update = jest.fn();
  render(<FilterPanel brands={brands} vendors={vendors} maxPriceCents={50000} query={{}} update={update} clear={jest.fn()} count={0} />);
  expect(screen.queryByRole('button', { name: 'Apply price' })).not.toBeInTheDocument();
  expect(screen.getByText('$0.00–$500.00')).toBeInTheDocument();
  expect(screen.getByRole('slider', { name: 'Minimum price' })).toHaveValue('0');
  expect(screen.getByRole('slider', { name: 'Maximum price' })).toHaveValue('50000');
  expect(update).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole('slider', { name: 'Minimum price' }), { target: { value: '1200' } });
  expect(screen.getByText('$12.00–$500.00')).toBeInTheDocument();
  jest.advanceTimersByTime(300);
  expect(update).toHaveBeenCalledWith({ minPrice: '1200', maxPrice: undefined });
  const section = screen.getByRole('button', { name: 'Brands' });
  fireEvent.click(section);
  expect(section).toHaveAttribute('aria-expanded', 'false');
  jest.useRealTimers();
});

test('does not apply a default price filter or show NaN when bounds are unavailable', () => {
  const update = jest.fn();
  const { container } = render(<FilterPanel brands={brands} vendors={vendors} maxPriceCents={undefined as unknown as number} query={{}} update={update} clear={jest.fn()} count={0} />);
  expect(container).not.toHaveTextContent('NaN');
  expect(screen.getByText('Price range is currently unavailable.')).toBeInTheDocument();
  expect(update).not.toHaveBeenCalled();
});

test('stock is enabled by default and discounted products enable stock', () => {
  const update = jest.fn();
  render(<FilterPanel brands={brands} vendors={vendors} maxPriceCents={50000} query={{}} update={update} clear={jest.fn()} count={0} />);
  const stock = screen.getByRole('switch', { name: 'Only products in stock' });
  expect(stock).toBeChecked();
  fireEvent.click(stock);
  expect(update).toHaveBeenLastCalledWith({ inStock: 'false' });
  fireEvent.click(screen.getByRole('switch', { name: 'Only discounted products' }));
  expect(update).toHaveBeenLastCalledWith({ discounted: 'true', inStock: undefined });
});
