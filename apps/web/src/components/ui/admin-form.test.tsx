import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { useState } from 'react';
import { AdminSelect } from './admin-form';

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

it('filters searchable options, selects with Enter, and restores focus to the trigger', () => {
  const change = jest.fn();
  render(
    <>
      <label htmlFor="parent">Parent category</label>
      <AdminSelect
        id="parent"
        value="a"
        searchable
        onChange={change}
        options={[
          { value: 'a', label: 'Electronics' },
          { value: 'b', label: 'Home & Furniture' },
        ]}
      />
    </>,
  );
  const trigger = screen.getByRole('button', { name: 'Parent category' });
  fireEvent.click(trigger);
  const search = screen.getByRole('textbox', { name: 'Search options' });
  expect(search).toHaveFocus();
  fireEvent.change(search, { target: { value: 'home' } });
  expect(screen.getAllByRole('option')).toHaveLength(1);
  fireEvent.keyDown(search, { key: 'Enter' });
  expect(change).toHaveBeenCalledWith('b');
  expect(trigger).toHaveFocus();
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('supports listbox navigation, selection and Escape without losing trigger focus', () => {
  function Example() {
    const [value, setValue] = useState('a');
    return (
      <>
        <label htmlFor="choice">Pricing strategy</label>
        <AdminSelect
          id="choice"
          value={value}
          onChange={setValue}
          options={[
            { value: 'a', label: 'Fixed' },
            { value: 'b', label: 'Range' },
            { value: 'c', label: 'Category' },
          ]}
        />
      </>
    );
  }
  render(<Example />);
  const trigger = screen.getByRole('button', { name: 'Pricing strategy' });
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  expect(screen.getByRole('option', { name: 'Fixed' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: 'End' });
  expect(screen.getByRole('option', { name: 'Category' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
  expect(screen.getByRole('option', { name: 'Range' })).toHaveFocus();
  fireEvent.click(document.activeElement!);
  expect(trigger).toHaveTextContent('Range');
  expect(trigger).toHaveFocus();
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(trigger).toHaveFocus();
});
