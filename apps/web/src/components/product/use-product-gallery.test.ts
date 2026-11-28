import { act, renderHook } from '@testing-library/react';
import { useProductGallery } from './use-product-gallery';

const product = {
  id: 'p',
  name: 'Camera',
  slug: 'camera',
  priceCents: 1000,
  stockQuantity: 1,
  imageUrl: '/front.jpg',
  images: [{ url: '/front.jpg' }, { url: '/side.jpg' }, { url: '/back.jpg' }],
};

it('maps mouse position to every image, while touch uses explicit next/previous', () => {
  const { result } = renderHook(() => useProductGallery(product));
  const currentTarget = { getBoundingClientRect: () => ({ left: 100, width: 300 }) };
  for (const [clientX, index] of [
    [110, 0],
    [250, 1],
    [390, 2],
  ]) {
    act(() => result.current.move({ currentTarget, clientX, pointerType: 'mouse' } as never));
    expect(result.current.index).toBe(index);
  }
  act(() => result.current.move({ currentTarget, clientX: 110, pointerType: 'touch' } as never));
  expect(result.current.index).toBe(2);
  act(() => result.current.next());
  expect(result.current.index).toBe(0);
  act(() => result.current.previous());
  expect(result.current.index).toBe(2);
});

it('deduplicates images and removes failed sources without leaving an empty gallery slot', () => {
  const { result } = renderHook(() => useProductGallery(product));
  expect(result.current.images).toEqual(['/front.jpg', '/side.jpg', '/back.jpg']);
  act(() => {
    result.current.select(2);
    result.current.fail('/back.jpg');
  });
  expect(result.current.images[result.current.index]).toBe('/side.jpg');
});
