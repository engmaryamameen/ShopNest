'use client';

import { useMemo, useState, type PointerEvent } from 'react';
import type { ProductCardData } from './product.types';

/** Listing galleries arrive in the page response; moving a pointer never fetches product details. */
export function useProductGallery(product: ProductCardData) {
  const [failed, setFailed] = useState<string[]>([]);
  const [selected, setSelected] = useState(0);
  const images = useMemo(
    () =>
      [
        ...new Set(
          [product.imageUrl, ...(product.images ?? []).map((image) => image.url)].filter(
            (url): url is string => !!url,
          ),
        ),
      ].filter((url) => !failed.includes(url)),
    [product.imageUrl, product.images, failed],
  );
  const index = Math.min(selected, Math.max(0, images.length - 1));
  function move(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || images.length < 2) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setSelected(
      Math.max(
        0,
        Math.min(
          images.length - 1,
          Math.floor(((event.clientX - bounds.left) / bounds.width) * images.length),
        ),
      ),
    );
  }
  return {
    images,
    index,
    select: setSelected,
    move,
    next: () => setSelected((index + 1) % Math.max(1, images.length)),
    previous: () => setSelected((index - 1 + images.length) % Math.max(1, images.length)),
    fail: (url: string) => setFailed((urls) => (urls.includes(url) ? urls : [...urls, url])),
  };
}
