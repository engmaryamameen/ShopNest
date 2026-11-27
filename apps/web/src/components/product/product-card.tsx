'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { decodeProductText } from './product-text';
import { ProductCardMedia } from './product-card-media';
import { ProductPrice } from './product-price';
import { ProductRating } from './product-rating';
import type { ProductCardData } from './product.types';
import styles from './product-card.module.css';

export interface ProductCardProps {
  product: ProductCardData;
  priority?: boolean;
  showCategory?: boolean;
  selected?: boolean;
  priceAvailable?: boolean;
  /** The admin opens its existing detail drawer instead of leaving the grid. */
  onOpen?: () => void;
  mediaStart?: ReactNode;
  mediaEnd?: ReactNode;
  badge?: ReactNode;
  availability?: ReactNode;
  actions: ReactNode;
  /** Shopping adapters include the current price in their purchase button. */
  priceInActions?: boolean;
}

/** Shared visual foundation. Shopping and management operations live in adapters. */
export function ProductCard({
  product,
  priority = false,
  showCategory = false,
  selected = false,
  priceAvailable = true,
  onOpen,
  mediaStart,
  mediaEnd,
  badge,
  availability,
  actions,
  priceInActions = false,
}: ProductCardProps) {
  const name = decodeProductText(product.name);
  const href = `/products/${product.slug}`;
  const brand = product.brand?.name ? decodeProductText(product.brand.name) : null;
  const category =
    showCategory && product.category?.name ? decodeProductText(product.category.name) : null;

  return (
    <article
      data-testid="product-card"
      data-selected={selected || undefined}
      className={`${styles.card} @container/card group/product h-full min-w-0 overflow-hidden rounded-2xl border bg-white font-lato text-slate-900 transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none sm:rounded-[20px] ${selected ? 'border-[var(--shopnest-action)] ring-1 ring-[var(--shopnest-action)]' : 'border-slate-200/70 shadow-[0_2px_8px_rgb(15_23_42/3%)] hover:border-slate-300/80 hover:shadow-[0_8px_24px_rgb(15_23_42/8%)]'}`}
    >
      <div className={`${styles.media} relative m-3 mb-0 min-w-0 sm:m-4 sm:mb-0`}>
        <ProductCardMedia
          product={product}
          name={name}
          href={href}
          onOpen={onOpen}
          priority={priority}
        />
        {mediaStart && <div className="absolute left-0 top-0 z-10">{mediaStart}</div>}
        {mediaEnd && <div className="absolute right-0 top-0 z-10">{mediaEnd}</div>}
        {badge && <div className="pointer-events-none absolute bottom-1 left-1 z-10">{badge}</div>}
      </div>

      <div className={`${styles.information} flex min-w-0 flex-col px-3 pt-4 sm:px-4`}>
        <h3 className="h-10 text-sm font-bold leading-5 tracking-[-0.015em] [overflow-wrap:anywhere] @min-[220px]/card:h-11 @min-[220px]/card:text-base @min-[220px]/card:leading-[22px] @min-[280px]/card:h-12 @min-[280px]/card:text-lg @min-[280px]/card:leading-6">
          {onOpen ? (
            <button
              type="button"
              onClick={onOpen}
              title={name}
              aria-label={`View details for ${name}`}
              className="line-clamp-2 w-full rounded-sm text-left hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]"
            >
              {name}
            </button>
          ) : (
            <Link
              href={href}
              title={name}
              className="line-clamp-2 rounded-sm hover:text-[var(--shopnest-action)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]"
            >
              {name}
            </Link>
          )}
        </h3>
        {brand && (
          <p
            className="mt-1.5 truncate text-xs leading-5 text-slate-500 @min-[220px]/card:text-sm"
            title={brand}
          >
            {brand}
          </p>
        )}
        <div className="mt-2">
          <ProductRating average={product.ratingAverage} count={product.ratingCount} />
        </div>
        <div className="mt-auto">
          <ProductPrice
            priceCents={product.priceCents}
            compareAtPriceCents={product.compareAtPriceCents}
            available={priceAvailable}
            showCurrentPrice={!priceInActions}
          />
        </div>
      </div>
      <div className={`${styles.actions} px-3 pb-3 pt-3 sm:px-4 sm:pb-4 sm:pt-4`}>{actions}</div>
      {(category || availability) && (
        <div
          className={`${styles.footer} flex min-w-0 items-center justify-between gap-2 bg-slate-50/90 px-3 py-3 sm:px-4`}
        >
          {category && (
            <span
              className="min-w-0 truncate rounded-full bg-white px-2 py-1 text-[11px] leading-4 text-slate-600 ring-1 ring-inset ring-slate-200/60 @min-[220px]/card:text-xs"
              title={category}
            >
              {category}
            </span>
          )}
          {availability && (
            <div className="shrink-0 text-[11px] leading-5 text-slate-500 @min-[220px]/card:text-xs">
              {availability}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
