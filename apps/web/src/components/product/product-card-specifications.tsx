'use client';

import { ChevronDownIcon } from '@/assets/icons';
import { useRef } from 'react';
import { HorizontalFadeScroll } from '@/components/shared/horizontal-fade-effect';
import { decodeProductText } from './product-text';
import type { ProductCardData } from './product.types';

export function ProductCardSpecifications({
  attributes,
  onOpen,
}: {
  attributes: NonNullable<ProductCardData['attributes']>;
  onOpen?: () => void;
}) {
  const scroll = useRef<HTMLDivElement>(null);
  return (
    <HorizontalFadeScroll
      scrollRef={scroll}
      fadeSize="compact"
      className="w-full min-w-0"
      viewportClassName="flex min-w-0 items-center gap-1 overflow-x-auto py-1"
    >
      {attributes.map((attribute) => (
        <span
          key={attribute.slug}
          title={`${attribute.name}: ${decodeProductText(attribute.value)}`}
          className="max-w-[220px] shrink-0 truncate rounded bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 @min-[230px]/card:text-xs"
        >
          {attribute.name}: {decodeProductText(attribute.value)}
        </span>
      ))}
      {onOpen && (
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] text-[var(--shopnest-action)] hover:underline focus-visible:outline-none focus-visible:bg-sky-50 @min-[230px]/card:text-xs"
        >
          More specs <ChevronDownIcon className="size-3.5 shrink-0" />
        </button>
      )}
    </HorizontalFadeScroll>
  );
}
