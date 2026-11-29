'use client';

import { Skeleton, SkeletonStatus } from '@/components/ui/skeleton';
import Link from 'next/link';
import { CloseIcon } from '@/assets/icons';
import { ToastMessage } from '@/components/ui/toast';
import { SellerVerificationBadge } from './seller-verification-badge';
import { formatPrice } from '@/lib/format-price';
import { ProductCardMedia } from './product-card-media';
import { ProductRating } from './product-rating';
import { decodeProductText, getProductDisplayName } from './product-text';
import { ProductCartControl } from './product-cart-control';
import { useProductPreview } from './use-product-preview';
import { usePreviewDialog } from './use-preview-dialog';
import { useProductCardActions } from './use-product-card-actions';
import type { ProductCardData } from './product.types';

export function ProductPreviewModal({
  product,
  onClose,
}: {
  product: ProductCardData;
  onClose: () => void;
}) {
  const dialog = usePreviewDialog();
  const preview = useProductPreview(product);
  const detail = preview.data;
  const offer = preview.offer;
  const cart = useProductCardActions({
    ...product,
    offerId: offer?.id ?? null,
    stockQuantity: offer?.stockQuantity ?? 0,
  });
  const name = getProductDisplayName(detail?.name ?? product.name);
  const unavailable = !offer || offer.stockQuantity <= 0;
  return (
    <dialog
      ref={dialog}
      aria-label={`Preview ${name}`}
      aria-modal="true"
      onCancel={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          onClose();
        }
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget && !event.currentTarget.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_24px)] max-w-4xl overflow-y-auto overscroll-contain rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm motion-safe:animate-[range-dialog-in_180ms_ease-out_both]"
    >
      <div className="relative p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-500">Product preview</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product preview"
            className="grid size-10 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]"
          >
            <CloseIcon className="size-5" />
          </button>
        </div>
        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <div className="min-w-0">
            <ProductCardMedia
              key={detail?.id ?? product.id}
              product={detail ?? product}
              name={name}
              href={`/products/${product.slug}`}
              onOpen={() => {}}
              priority={false}
            />
            {(detail?.images.length ?? product.images?.length ?? 0) > 1 && (
              <p className="mt-2 text-center text-xs text-slate-500">
                Move across the image or tap to browse. Use ← and → with the keyboard.
              </p>
            )}
          </div>
          <div className="min-w-0 space-y-4">
            <div>
              {(offer?.vendor ?? product.vendor) && (
                <p className="mb-2 flex items-center gap-1.5 text-sm text-slate-500">
                  {decodeProductText(offer?.vendor.name ?? product.vendor!.name)}
                  {(offer?.vendor.verified ?? product.vendor?.verified) && (
                    <SellerVerificationBadge />
                  )}
                </p>
              )}
              <h2 className="text-xl font-semibold leading-7 sm:text-2xl">{name}</h2>
              {product.brand && (
                <p className="mt-2 text-sm text-slate-500">
                  {decodeProductText(product.brand.name)}
                </p>
              )}
            </div>
            <ProductRating
              average={detail?.ratingAverage ?? product.ratingAverage}
              count={detail?.ratingCount ?? product.ratingCount}
              showEmpty
            />
            {preview.isPending ? (
              <SkeletonStatus label="Loading specifications and offers" className="space-y-4 py-4"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-12 w-full rounded-lg" /><Skeleton className="h-11 w-full rounded-lg" /></SkeletonStatus>
            ) : preview.isError ? (
              <div role="alert" className="space-y-2 text-sm text-slate-600">
                <p>Product details couldn’t be loaded.</p>
                <button
                  type="button"
                  className="text-[var(--shopnest-action)] underline"
                  onClick={() => void preview.refetch()}
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                {!!preview.variants.length && (
                  <label className="block text-sm font-medium">
                    Choose an option
                    <select
                      aria-label="Product variant"
                      value={preview.variantId}
                      onChange={(event) => preview.selectVariant(event.target.value)}
                      className="mt-2 block min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:outline-[var(--shopnest-action)]"
                    >
                      <option value="">Select an option</option>
                      {preview.variants.map((variant) => (
                        <option key={variant.id} value={variant.id}>
                          {decodeProductText(variant.label)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {preview.offers.length > 1 && (
                  <label className="block text-sm font-medium">
                    Seller
                    <select
                      aria-label="Choose seller"
                      value={offer?.id ?? ''}
                      onChange={(event) => preview.setOfferId(event.target.value)}
                      className="mt-2 block min-h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      {preview.offers.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.vendor.name} · {formatPrice(item.priceCents)} ·{' '}
                          {item.stockQuantity > 0 ? 'In stock' : 'Out of stock'}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {offer && (
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-2xl font-bold text-slate-950">
                      {formatPrice(offer.priceCents)}
                    </span>
                    {offer.compareAtPriceCents && offer.compareAtPriceCents > offer.priceCents && (
                      <>
                        <s className="text-sm text-slate-400">
                          {formatPrice(offer.compareAtPriceCents)}
                        </s>
                        <span className="text-sm text-emerald-700">
                          Save {formatPrice(offer.compareAtPriceCents - offer.priceCents)}
                        </span>
                      </>
                    )}
                  </div>
                )}
                {!!detail?.attributes.length && (
                  <dl className="space-y-2 text-sm">
                    {detail.attributes.map((attribute) => (
                      <div
                        key={attribute.slug}
                        className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-3"
                      >
                        <dt className="text-slate-500">{decodeProductText(attribute.name)}</dt>
                        <dd className="break-words">{decodeProductText(attribute.value)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="text-xs text-slate-500">
                  {!preview.variantId && preview.variants.length
                    ? 'Choose an option before adding to your cart.'
                    : offer
                      ? `${offer.stockQuantity} available from this seller`
                      : 'Currently unavailable'}
                </p>
                <ProductCartControl
                  {...cart}
                  name={name}
                  unavailable={unavailable}
                  chooseOptions={!preview.variantId && preview.variants.length > 0}
                />
              </>
            )}
            <Link
              href={`/products/${product.slug}`}
              className="inline-block py-2 text-sm text-[var(--shopnest-action)] hover:underline"
            >
              View full product details →
            </Link>
          </div>
        </div>
      </div>
      {cart.notice && <ToastMessage {...cart.notice} />}
    </dialog>
  );
}
