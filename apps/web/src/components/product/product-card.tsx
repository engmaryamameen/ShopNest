'use client';

import Link from 'next/link';
import { ProductEyeIcon } from '@/components/ui/icons/product-icons';
import { formatPrice } from '@/lib/format-price';
import { SellerVerificationBadge } from './seller-verification-badge';
import { ProductCardSpecifications } from './product-card-specifications';
import { ProductCardMedia } from './product-card-media';
import { ProductRating } from './product-rating';
import { decodeProductText, getProductDisplayName } from './product-text';
import { getProductCardPricing } from './product-card-pricing';
import type { ProductCardProps } from './product-card.types';
import styles from './product-card.module.css';
import { getProductBadges, ProductBadgeList } from './product-status-badge';
import { recordShoppingActivity } from '@/lib/shopping-activity';

export type { ProductCardProps } from './product-card.types';

/** One product-information layout everywhere; adapters supply contextual controls. */
export function ProductCard({
  product,
  priority = false,
  priceAvailable,
  priceId,
  selected = false,
  onOpen,
  mediaStart,
  mediaEnd,
  badge,
  availability,
  beforeActions,
  actions,
  compactActions = false,
}: ProductCardProps) {
  const name = getProductDisplayName(product.name);
  const brand = product.brand?.name ? decodeProductText(product.brand.name).trim() : '';
  const href = `/products/${product.slug}`;
  const { hasPrice, savingsCents } = getProductCardPricing(
    product,
    priceAvailable,
  );
  const detailClass =
    'relative grid size-11 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:text-slate-900 motion-reduce:transition-none';

  return (
    <article
      data-testid="product-card"
      data-selected={selected || undefined}
      onClickCapture={event => {
        const control = (event.target as Element).closest('button, a');
        if (control instanceof HTMLAnchorElement && control.getAttribute('href')?.startsWith('/products/') || control && /^(View |Preview )/.test(control.getAttribute('aria-label') ?? '')) recordShoppingActivity('clicks', product.id);
      }}
      className={`${styles.card} @container/card group/product group/feature h-full min-w-0 snap-start gap-y-3 rounded-xl bg-white p-3 pb-4 font-lato text-slate-950 border border-slate-200/70 shadow-none transition-shadow duration-200 motion-reduce:transition-none data-[selected=true]:bg-sky-50 hover:shadow-[0_8px_24px_rgb(15_23_42/12%)]`}
    >
      <div className={`${styles.media} relative min-w-0`}>
        <ProductCardMedia
          product={product}
          name={name}
          href={href}
          onOpen={onOpen}
          priority={priority}
        />
        <div className={`absolute left-2 z-10 ${mediaEnd ? 'max-w-[calc(100%_-_60px)]' : 'max-w-[calc(100%_-_16px)]'} ${mediaStart ? 'top-14' : 'top-2'}`}><ProductBadgeList badges={getProductBadges(product)} /></div>
        {mediaStart && <div className="absolute left-1 top-1 z-10">{mediaStart}</div>}
        {mediaEnd && <div className="absolute right-0 top-0 z-10">{mediaEnd}</div>}
        {badge && <div className="pointer-events-none absolute bottom-1 left-1 z-10">{badge}</div>}
      </div>
      <div className={`${styles.information} flex min-w-0 flex-col gap-2`}>
        <div className="flex min-w-0 flex-col gap-1.5">
          {product.vendor && (
            <div className="flex min-w-0 items-center gap-1 text-xs text-slate-500 @min-[230px]/card:text-sm">
              <span className="truncate" title={decodeProductText(product.vendor.name)}>
                {decodeProductText(product.vendor.name)}
              </span>
              {product.vendor.verified && <SellerVerificationBadge />}
            </div>
          )}
          <h3 className="min-w-0 text-base font-bold leading-5 @min-[230px]/card:text-xl @min-[230px]/card:leading-[26px]">
            {onOpen ? (
              <button
                type="button"
                onClick={onOpen}
                title={name}
                aria-label={`View details for ${name}`}
                className="block w-full truncate rounded-sm text-left focus-visible:outline-none focus-visible:shadow-md"
              >
                {name}
              </button>
            ) : (
              <Link
                href={href}
                title={name}
                className="block truncate rounded-sm focus-visible:outline-none focus-visible:shadow-md"
              >
                {name}
              </Link>
            )}
          </h3>
          {brand && (
            <p
              className="truncate text-xs font-normal leading-[18px] text-black/60 @min-[230px]/card:text-base @min-[230px]/card:leading-[22px]"
              title={brand}
            >
              {brand}
            </p>
          )}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <ProductRating average={product.ratingAverage} count={product.ratingCount} showEmpty />
          {!!product.soldCount && (
            <span
              className="text-[10px] text-slate-500 @min-[230px]/card:text-xs"
              title="Paid or pay-on-fulfilment units across sellers, excluding refunded orders"
            >
              · {product.soldCount.toLocaleString('en-US')} sold
            </span>
          )}
          {!!product.cartCount && (
            <span className="text-[10px] text-slate-500 @min-[230px]/card:text-xs" title="Shopping carts active in the last 30 days">
              · {product.cartCount.toLocaleString('en-US')} in {product.cartCount === 1 ? 'cart' : 'carts'}
            </span>
          )}
        </div>
        {!!product.attributes?.length && (
          <ProductCardSpecifications attributes={product.attributes} onOpen={onOpen} />
        )}
        <div className="mt-auto flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
          <span
            id={priceId}
            className={
              hasPrice
                ? 'text-base font-bold leading-[26px] text-slate-950 @min-[230px]/card:text-xl'
                : 'text-sm text-slate-500'
            }
          >
            {hasPrice ? formatPrice(product.priceCents) : 'Not priced'}
          </span>
          {savingsCents > 0 && (
            <span className="relative text-xs text-slate-500 line-through @min-[230px]/card:text-sm">
              <span className="sr-only">Original price </span>
              {formatPrice(product.compareAtPriceCents!)}
            </span>
          )}
          {savingsCents > 0 && (
            <span className="text-[10px] text-emerald-700 @min-[230px]/card:text-xs">
              Save {formatPrice(savingsCents)}
            </span>
          )}
        </div>
      </div>
      <div className={`${styles.actions} min-w-0 pt-1`}>
        {beforeActions && <div className="mb-3">{beforeActions}</div>}
        {availability && <p className="mb-2 text-xs leading-5 text-slate-500">{availability}</p>}
        <div className="flex min-w-0 gap-0 transition-[gap] duration-200 group-hover/product:gap-2 group-has-[:focus-visible]/product:gap-2 [@media(hover:none)]:gap-2 motion-reduce:transition-none">
          <div
            className={`${compactActions ? '@max-[200px]/card:hidden' : ''} w-0 shrink-0 overflow-hidden opacity-0 transition-[width,opacity] duration-200 group-hover/product:w-11 group-hover/product:opacity-100 group-has-[:focus-visible]/product:w-11 group-has-[:focus-visible]/product:opacity-100 [@media(hover:none)]:w-11 [@media(hover:none)]:opacity-100 motion-reduce:transition-none`}
          >
            {onOpen ? (
              <button
                type="button"
                onClick={onOpen}
                aria-label={`Preview ${name}`}
                title="Preview product"
                className={detailClass}
              >
                <ProductEyeIcon />
                <span className="sr-only">Details</span>
              </button>
            ) : (
              <Link
                href={href}
                aria-label={`View ${name} details`}
                title="View product details"
                className={detailClass}
              >
                <ProductEyeIcon />
                <span className="sr-only">Details</span>
              </Link>
            )}
          </div>
          {actions && <div className="min-w-0 flex-1">{actions}</div>}
        </div>
      </div>
    </article>
  );
}
