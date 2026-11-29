import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { VendorNewProduct } from './vendor-new-product';
import { api } from '@/lib/api';

global.ResizeObserver = class ResizeObserver { observe() {} unobserve() {} disconnect() {} };

jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock('@/lib/api', () => ({ ApiError: class ApiError extends Error {}, api: { vendorCreateProduct: jest.fn() } }));

it('submits the vendor product with its optional grouped details', async () => {
  jest.mocked(api.vendorCreateProduct).mockResolvedValue({} as never);
  render(<VendorNewProduct categories={[{ id: 'cat', name: 'Home', slug: 'home', parentId: null, isActive: true } as never]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Add a product' }));
  fireEvent.change(screen.getByLabelText('Product name'), { target: { value: 'Desk lamp' } });
  fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Adjustable desk lamp' } });
  fireEvent.click(screen.getByRole('button', { name: 'Category' }));
  fireEvent.click(screen.getByRole('option', { name: 'Home' }));
  fireEvent.change(screen.getByLabelText('Price (USD)'), { target: { value: '23' } });
  fireEvent.change(screen.getByLabelText('Stock'), { target: { value: '5' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add grouped detail' }));
  fireEvent.change(screen.getByLabelText('Detail 1 group'), { target: { value: 'Materials & care' } });
  fireEvent.change(screen.getByLabelText('Detail 1 label'), { target: { value: 'Material' } });
  fireEvent.change(screen.getByLabelText('Value'), { target: { value: 'Steel' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit for review' }));
  await waitFor(() => expect(api.vendorCreateProduct).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 'cat', priceCents: 2300, stockQuantity: 5, contentAttributes: [{ groupName: 'Materials & care', label: 'Material', value: 'Steel', valueType: 'TEXT', unit: null, position: 0 }] })));
  expect(await screen.findByText('Product submitted for administrator review.')).toBeInTheDocument();
});
