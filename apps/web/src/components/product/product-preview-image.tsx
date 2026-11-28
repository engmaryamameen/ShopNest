'use client';

import Image from 'next/image';
import { ProductImageIcon } from '@/components/ui/icons/product-icons';
import { useImageFallback } from '@/components/ui/use-image-fallback';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';

export function ProductPreviewImage({
  src,
  alt,
  sizes,
  onReady,
  priority = false,
}: {
  src?: string | null;
  alt: string;
  sizes: string;
  onReady?: () => void;
  priority?: boolean;
}) {
  const image = useImageFallback(src);
  return image.src ? (
    <Image
      src={image.src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className="object-contain p-2 transition-transform duration-300 motion-safe:group-hover/feature:scale-[1.03] motion-reduce:transition-none"
      onLoad={onReady}
      onError={() => { image.onError(); onReady?.(); }}
      unoptimized={!isFirstPartyImageUrl(image.src)}
    />
  ) : (
    <span
      className="absolute inset-0 grid place-items-center text-slate-300"
      aria-label="Image unavailable"
    >
      <ProductImageIcon />
    </span>
  );
}
