'use client';
import Image from 'next/image';
import Link from 'next/link';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { useImageFallback } from '@/components/ui/use-image-fallback';
import { ProductImageIcon } from '@/components/ui/icons/product-icons';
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
  const primary = useImageFallback(product.imageUrl);
  // Detail-shaped data may provide a gallery; never fetch one per card.
  const secondary = useImageFallback(
    product.images?.find((image) => image.url !== product.imageUrl)?.url,
  );
  const contents = primary.src ? (
    <>
      <Image
        src={primary.src}
        alt={name}
        fill
        priority={priority}
        sizes="(max-width: 480px) 50vw, (max-width: 768px) 33vw, (max-width: 1440px) 25vw, 280px"
        className={`object-contain p-2 transition-opacity duration-200 motion-reduce:transition-none ${secondary.src ? '[@media(hover:hover)]:group-hover/product:opacity-0 [@media(hover:hover)]:group-focus-within/product:opacity-0' : ''}`}
        onError={primary.onError}
        unoptimized={!isFirstPartyImageUrl(primary.src)}
      />
      {secondary.src && (
        <Image
          src={secondary.src}
          alt=""
          fill
          sizes="280px"
          loading="lazy"
          className="object-contain p-2 opacity-0 transition-opacity duration-200 [@media(hover:hover)]:group-hover/product:opacity-100 [@media(hover:hover)]:group-focus-within/product:opacity-100 motion-reduce:transition-none"
          onError={secondary.onError}
          unoptimized={!isFirstPartyImageUrl(secondary.src)}
        />
      )}
    </>
  ) : (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300">
      <ProductImageIcon />
      <span className="text-xs text-slate-500">Image unavailable</span>
    </div>
  );
  const className =
    'relative block aspect-square w-full overflow-hidden rounded-md bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]';
  return onOpen ? (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`View image and details for ${name}`}
      className={className}
    >
      {contents}
    </button>
  ) : (
    <Link href={href} aria-label={`View ${name}`} className={className}>
      {contents}
    </Link>
  );
}
