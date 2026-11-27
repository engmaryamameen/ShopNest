'use client';

import { useId } from 'react';
import { ProductBagIcon, ProductHeartIcon } from '@/components/ui/icons/product-icons';
import { ToastMessage } from '@/components/ui/toast';
import { formatPrice } from '@/lib/format-price';
import { ProductCard } from './product-card';
import { decodeProductText } from './product-text';
import { useProductCardActions } from './use-product-card-actions';
import type { ProductCardData } from './product.types';

export function StorefrontProductCard({
  product,
  priority = false,
  showCategory = false,
  initiallySaved = false,
}: {
  product: ProductCardData;
  priority?: boolean;
  showCategory?: boolean;
  initiallySaved?: boolean;
}) {
  const { saved, cartPending, wishlistPending, addToCart, toggleWishlist, notice } =
    useProductCardActions(product, initiallySaved);
  const priceId = useId();
  const name = decodeProductText(product.name);
  const unavailable = product.stockQuantity <= 0 || !product.offerId;
  return (
    <>
      <ProductCard
        product={product}
        priority={priority}
        showCategory={showCategory}
        priceInActions
        mediaEnd={
          <button
            type="button"
            aria-label={`${saved ? 'Remove' : 'Add'} ${name} ${saved ? 'from' : 'to'} wishlist`}
            aria-pressed={saved}
            aria-busy={wishlistPending}
            disabled={wishlistPending}
            onClick={toggleWishlist}
            className={`flex size-10 items-center justify-center rounded-full border border-slate-100 bg-white shadow-[0_2px_6px_rgb(15_23_42/6%)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:opacity-50 motion-reduce:transition-none ${saved ? 'text-[var(--shopnest-action)]' : 'text-slate-500 hover:bg-sky-50 hover:text-[var(--shopnest-action)]'}`}
          >
            <ProductHeartIcon filled={saved} />
          </button>
        }
        availability={
          <span
            className={`flex items-center gap-1.5 ${unavailable ? 'text-slate-500' : 'text-emerald-700'}`}
          >
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
            {unavailable ? 'Unavailable' : 'In stock'}
          </span>
        }
        actions={
          <button
            type="button"
            onClick={addToCart}
            disabled={unavailable || cartPending}
            aria-busy={cartPending}
            aria-label={unavailable ? `${name} is unavailable` : `Add ${name} to cart`}
            aria-describedby={priceId}
            className="flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-xl bg-[var(--shopnest-action)] px-2 py-2 font-semibold text-white transition-colors hover:bg-[#006a9b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:cursor-default disabled:bg-slate-100 disabled:text-slate-500 motion-reduce:transition-none @min-[260px]/card:min-h-12 @min-[260px]/card:flex-row @min-[260px]/card:gap-3 @min-[260px]/card:px-3 @min-[260px]/card:py-2.5"
          >
            <span
              id={priceId}
              className="text-base font-bold leading-5 tracking-tight tabular-nums @min-[220px]/card:text-lg @min-[220px]/card:leading-6 @min-[260px]/card:text-xl"
            >
              {formatPrice(product.priceCents)}
            </span>
            <span
              aria-hidden="true"
              className="hidden h-5 w-px shrink-0 bg-current opacity-25 @min-[260px]/card:block"
            />
            <span className="flex items-center justify-center gap-2">
              {cartPending ? (
                <span
                  aria-hidden="true"
                  className="size-[18px] animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
                />
              ) : (
                <ProductBagIcon />
              )}
              <span className="text-xs @min-[220px]/card:text-sm">
                {unavailable ? 'Unavailable' : cartPending ? 'Adding…' : 'Add to cart'}
              </span>
            </span>
          </button>
        }
      />
      {notice && <ToastMessage {...notice} />}
    </>
  );
}
