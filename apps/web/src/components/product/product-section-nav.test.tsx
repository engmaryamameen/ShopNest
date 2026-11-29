import { fireEvent, render, screen } from '@testing-library/react';
import { ProductSectionNav } from './product-section-nav';

const sections = [{ id: 'description', label: 'Description' }, { id: 'specifications', label: 'Specifications' }];

test('scrolls to the chosen section without navigating away', () => {
  const scroll = jest.fn();
  const target = document.createElement('section');
  target.id = 'specifications';
  target.scrollIntoView = scroll;
  document.body.appendChild(target);
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: jest.fn().mockReturnValue({ matches: false }) });
  render(<ProductSectionNav sections={sections} />);
  fireEvent.click(screen.getByRole('link', { name: 'Specifications' }));
  expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
  expect(window.location.hash).toBe('#specifications');
  expect(screen.getByRole('link', { name: 'Specifications' })).toHaveAttribute('aria-current', 'location');
  target.remove();
});

test('honors reduced motion', () => {
  const scroll = jest.fn();
  const target = document.createElement('section');
  target.id = 'specifications';
  target.scrollIntoView = scroll;
  document.body.appendChild(target);
  Object.defineProperty(window, 'matchMedia', { configurable: true, value: jest.fn().mockReturnValue({ matches: true }) });
  render(<ProductSectionNav sections={sections} />);
  fireEvent.click(screen.getByRole('link', { name: 'Specifications' }));
  expect(scroll).toHaveBeenCalledWith({ behavior: 'instant', block: 'start' });
  target.remove();
});
