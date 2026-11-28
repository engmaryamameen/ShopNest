'use client';
import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { ProductImageIcon } from '@/components/ui/icons/product-icons';
import { useProductGallery } from './use-product-gallery';
import type { ProductCardData } from './product.types';

export function ProductCardMedia({
  product,
  name,
  href,
  onOpen,
  priority,
}: {
  product: ProductCardData;
  name: string;
  href: string;
  onOpen?: () => void;
  priority: boolean;
}) {
  const gallery = useProductGallery(product);
  const pointerType = useRef('mouse');
  const contents = (
    <>
      {gallery.images.length ? (
        gallery.images.map((url, index) => (
          <Image
            key={url}
            src={url}
            alt={index === gallery.index ? name : ''}
            fill
            priority={priority && index === 0}
            loading={priority && index === 0 ? undefined : 'lazy'}
            sizes="(max-width: 480px) 50vw, (max-width: 768px) 33vw, (max-width: 1440px) 25vw, 300px"
            className={`object-contain p-3 transition-opacity duration-150 motion-reduce:transition-none ${index === gallery.index ? 'opacity-100' : 'opacity-0'}`}
            onError={() => gallery.fail(url)}
            unoptimized={!isFirstPartyImageUrl(url)}
          />
        ))
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300">
          <ProductImageIcon />
          <span className="text-xs text-slate-500">Image unavailable</span>
        </div>
      )}
      {gallery.images.length > 1 && (
        <span
          className="absolute inset-x-3 bottom-2 flex justify-center gap-1.5"
          aria-hidden="true"
        >
          {gallery.images.map((url, index) => (
            <span
              key={url}
              className={`size-1.5 shrink-0 rounded-full transition-colors ${index === gallery.index ? 'bg-[var(--shopnest-action)]' : 'bg-slate-300'}`}
            />
          ))}
        </span>
      )}
    </>
  );
  const className =
    'relative block aspect-square w-full overflow-hidden @min-[200px]/card:aspect-auto @min-[200px]/card:h-[180px] rounded-lg bg-white focus-visible:outline-none focus-visible:shadow-md';
  const interactions = {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      pointerType.current = event.pointerType;
    },
    onPointerMove: gallery.move,
    onPointerLeave: () => gallery.select(0),
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (gallery.images.length < 2) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        if (event.key === 'ArrowRight') gallery.next();
        else gallery.previous();
      }
    },
  };
  return onOpen ? (
    <button
      type="button"
      {...interactions}
      onClick={() =>
        pointerType.current !== 'mouse' && gallery.images.length > 1 ? gallery.next() : onOpen()
      }
      aria-label={`View image and details for ${name}${gallery.images.length > 1 ? '; tap to change image or use arrow keys' : ''}`}
      className={className}
    >
      {contents}
    </button>
  ) : (
    <Link href={href} {...interactions} aria-label={`View ${name}`} className={className}>
      {contents}
    </Link>
  );
}
