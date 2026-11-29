import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProductGallery } from './product-gallery';
import type { ProductDetailResponse } from '@/lib/api-types';

jest.mock('next/image', () => ({ __esModule: true, default: ({ fill: _fill, priority: _priority, unoptimized: _unoptimized, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean; unoptimized?: boolean }) => <img {...props} /> }));

const images = [{ url: '/one.jpg', altText: 'Front' }, { url: '/two.jpg', altText: 'Back' }];

test('navigates real product images using the arrows and thumbnails', () => {
  render(<ProductGallery name="Lamp" images={images} />);
  expect(screen.getByAltText('Front')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Next product image' }));
  expect(screen.getByAltText('Back')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'View product image 2' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'View product image 1' }));
  expect(screen.getByAltText('Front')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Previous product image' }));
  expect(screen.getByAltText('Back')).toBeInTheDocument();
});

test('handles missing and failed images without dead navigation', () => {
  const { rerender } = render(<ProductGallery name="Lamp" images={[]} />);
  expect(screen.getByText('Image unavailable')).toBeInTheDocument();
  rerender(<ProductGallery name="Lamp" images={[images[0]]} />);
  fireEvent.error(screen.getByAltText('Front'));
  expect(screen.getByText('Image unavailable')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Next product image' })).not.toBeInTheDocument();
});

test('shows a pointer-following magnification and dismisses it on leave', () => {
  const { container } = render(<ProductGallery name="Lamp" images={images} />);
  const image = screen.getByAltText('Front');
  const frame = image.parentElement!;
  jest.spyOn(screen.getByRole('region', { name: 'Product images' }), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 450, height: 400, right: 450, bottom: 400, x: 0, y: 0, toJSON: () => ({}) });
  jest.spyOn(frame, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 200, height: 400, right: 200, bottom: 400, x: 0, y: 0, toJSON: () => ({}) });
  fireEvent.mouseMove(frame, { clientX: 100, clientY: 200 });
  const zoomImage = container.querySelector('div[aria-hidden="true"] img') as HTMLImageElement;
  expect(zoomImage).toHaveAttribute('src', '/one.jpg');
  expect(zoomImage.parentElement).toHaveClass('fixed');
  expect(zoomImage.parentElement?.style.left).toBe('514px');
  expect(zoomImage.parentElement?.style.width).toBe(`${Math.max(0, window.innerWidth - 514 - 16)}px`);
  expect(zoomImage.style.transformOrigin).toBe('50% 50%');
  fireEvent.mouseMove(frame, { clientX: 200, clientY: 0 });
  expect(zoomImage.style.transformOrigin).toBe('100% 0%');
  fireEvent.mouseLeave(frame);
  expect(zoomImage.parentElement).toHaveClass('opacity-0', 'invisible');
});

test('shares a direct product link from the gallery even with one image', async () => {
  const showModal = HTMLDialogElement.prototype.showModal;
  const close = HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  try {
    render(<ProductGallery name="Lamp" images={[images[0]]} product={{ slug: 'lamp', name: 'Lamp', imageUrl: '/one.jpg', stockQuantity: 10, priceCents: 1200 } as ProductDetailResponse} />);
    fireEvent.click(screen.getByRole('button', { name: 'Share Lamp' }));
    expect(screen.getByRole('dialog', { name: 'Share this product' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Product link' })).toHaveValue('http://localhost/products/lamp');
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('http://localhost/products/lamp'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Link copied to clipboard.'));
    fireEvent.click(screen.getByRole('button', { name: 'Close share dialog' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Share this product' })).not.toBeInTheDocument());
  } finally {
    cleanup();
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;
  }
});
