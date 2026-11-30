'use client';

import { useState } from 'react';
import type { CartItem } from '@/lib/api-types';
import { useIsMutating } from '@tanstack/react-query';
import { ArrowRightIcon, CloseIcon } from '@/assets/icons';
import { ProductCartControl } from '@/components/product/product-cart-control';
import { ProductPreviewImage } from '@/components/product/product-preview-image';
import { decodeProductText, getProductDisplayName } from '@/components/product/product-text';
import { useToast } from '@/components/ui/toast';
import { ApiError } from '@/lib/api';
import { formatPrice } from '@/lib/format-price';
import {
  CART_ITEMS_MUTATION_KEY,
  cartItemMutationFilter,
  useCart,
  useRemoveCartItem,
  useUpsertCartItem,
} from '@/lib/use-cart';
import type { CartFeedback } from './cart-feedback-context';
import { useCartFeedbackDialog } from './use-cart-feedback-dialog';
import { useCartFeedbackPosition } from './use-cart-feedback-position';
import { CartFeedbackOffer } from './cart-feedback-offer';
import { ProductVerifiedIcon } from '@/components/ui/icons/product-icons';

export function CartFeedbackDialog({
  feedback,
  onClose,
  onOpenCart,
}: {
  feedback: CartFeedback;
  onClose: () => void;
  onOpenCart: () => void;
}) {
  const { dialog, closing, close } = useCartFeedbackDialog(onClose);
  const position = useCartFeedbackPosition();
  const cart = useCart();
  const upsert = useUpsertCartItem();
  const remove = useRemoveCartItem();
  const toast = useToast();
  const itemPending = useIsMutating(cartItemMutationFilter(feedback.offerId)) > 0;
  const cartPending = useIsMutating({ mutationKey: CART_ITEMS_MUTATION_KEY }) > 0;
  const [removingItem, setRemovingItem] = useState<CartItem | null>(null);
  const item = cart.data?.items.find((line) => line.vendorOfferId === feedback.offerId) ?? removingItem;
  const updating = cartPending || cart.isFetching;
  const name = item ? getProductDisplayName(item.product.name) : feedback.preview ? getProductDisplayName(feedback.preview.name) : '';
  const imageUrl = item?.product.imageUrl ?? feedback.preview?.imageUrl ?? null;
  const vendorName = item?.vendor.name ?? feedback.preview?.vendorName;
  const maxQuantity = Math.max(
    0,
    Math.min(cart.data?.maxQuantityPerProduct ?? 10, item?.stockQuantity ?? 0),
  );
  const itemCount = cart.data?.items.reduce((count, line) => count + line.quantity, 0) ?? 0;
  const pricing = cart.data?.pricing;
  const savings = pricing
    ? pricing.directDiscountCents + pricing.automaticDiscountCents + pricing.couponDiscountCents
    : 0;
  // Only the server quote can include tax and active promotions accurately.
  const total = pricing?.totalCents;

  async function changeQuantity(quantity: number) {
    if (!item || itemPending || upsert.isPending || quantity < 1 || quantity > maxQuantity) return;
    try {
      await upsert.mutateAsync({ vendorOfferId: item.vendorOfferId, quantity });
    } catch (error) {
      toast({
        title: 'Cart wasn’t updated',
        message: error instanceof ApiError ? error.message : 'Please try again.',
      });
    }
  }

  async function removeItem() {
    if (!item || itemPending || remove.isPending) return;
    setRemovingItem(item);
    try {
      await remove.mutateAsync(item.vendorOfferId);
      close();
    } catch (error) {
      setRemovingItem(null);
      toast({
        title: 'Product wasn’t removed',
        message: error instanceof ApiError ? error.message : 'Please try again.',
      });
    }
  }

  return (
    <dialog
      ref={dialog}
      data-cart-dialog="preview"
      data-closing={closing || undefined}
      aria-labelledby="cart-feedback-title"
      aria-modal="true"
      style={position}
      onCancel={(event) => {
        if (event.target === event.currentTarget) {
          event.preventDefault();
          close();
        }
      }}
      onClose={(event) => {
        if (event.target === event.currentTarget && !event.currentTarget.open) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className={`fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-visible rounded-t-3xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/35 sm:bottom-auto sm:left-auto sm:right-[var(--cart-preview-right)] sm:top-[var(--cart-preview-top)] sm:max-h-[var(--cart-preview-height)] sm:w-[calc(100%_-_48px)] sm:max-w-[520px] sm:rounded-2xl ${
        closing
          ? 'motion-safe:animate-[range-sheet-out_180ms_ease-in_both] sm:motion-safe:animate-[range-dialog-out_180ms_ease-in_both]'
          : 'motion-safe:animate-[range-sheet-in_240ms_cubic-bezier(0.2,0.8,0.2,1)_both] sm:motion-safe:animate-[range-dialog-in_200ms_ease-out_both]'
      }`}
    >
      <div className="flex max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl sm:max-h-[var(--cart-preview-height)] sm:rounded-2xl">
        <div
          aria-hidden="true"
          className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-slate-200 sm:hidden"
        />
        <header className="flex shrink-0 items-center gap-2.5 px-4 py-2.5 sm:px-5">
          <h2 id="cart-feedback-title" className="flex-1 text-lg font-semibold tracking-tight">
            {feedback.pending ? 'Your cart' : 'Added to cart'}
          </h2>
          <button
            type="button"
            autoFocus
            aria-label="Close cart preview"
            onClick={close}
            className="grid size-10 shrink-0 place-items-center rounded-full text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:bg-slate-100"
          >
            <CloseIcon className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 sm:flex-none sm:overflow-visible sm:px-5">
          {remove.isSuccess && !item ? (
            <p role="status" className="py-6 text-sm text-slate-500">Product removed from your cart.</p>
          ) : item || feedback.preview ? (
            <section
              aria-label="Updated product"
              className="rounded-xl border border-slate-200 p-3"
            >
              <div className="flex min-h-[88px] items-start gap-3">
                <div className="relative size-[72px] shrink-0 rounded-lg bg-white">
                  <ProductPreviewImage src={imageUrl} alt={name} sizes="72px" />
                </div>
                <div className="min-w-0 flex-1 py-1">
                  {vendorName && <p className="flex min-w-0 items-center gap-1 text-xs text-slate-500"><span className="truncate">{decodeProductText(vendorName)}</span>{item?.vendor.verified && <ProductVerifiedIcon className="size-4" />}</p>}
                  <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5">{name}</h3>
                  {item?.variantLabel && (
                    <p className="mt-1 text-sm text-slate-500">
                      {decodeProductText(item.variantLabel)}
                    </p>
                  )}
                </div>
              </div>
              {item && !feedback.pending ? <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p aria-label="Product total" className="text-xl font-bold tabular-nums">
                  {updating ? (
                    <span className="text-sm font-normal text-slate-500">—</span>
                  ) : (
                    formatPrice(item.lineTotalCents ?? item.priceCents * item.quantity)
                  )}
                </p>
                <div className="@container/card w-[188px] max-w-full">
                  <ProductCartControl
                    name={name}
                    cartQuantity={item.quantity}
                    maxQuantity={maxQuantity}
                    cartPending={itemPending || remove.isPending || !!removingItem}
                    unavailable={item.offerStatus !== 'ACTIVE' || maxQuantity < 1}
                    addToCart={() => {}}
                    setCartQuantity={(quantity) => void changeQuantity(quantity)}
                    removeFromCart={() => void removeItem()}
                  />
                </div>
              </div> : <div aria-label="Updating product in cart" role="status" className="mt-2 flex h-11 items-center justify-between gap-2">
                <span className="sr-only">Updating product in cart</span>
                <span aria-hidden="true" className="h-5 w-16 rounded bg-slate-100" />
                <span aria-hidden="true" className="h-11 w-[188px] max-w-full rounded-lg border border-slate-200 bg-slate-50" />
              </div>}
            </section>
          ) : updating ? (
            <div className="min-h-[100px]" aria-hidden="true" />
          ) : (
            <div role="status" className="py-6 text-sm text-slate-600">
              <p>Your product preview couldn’t be loaded.</p>
              <button
                type="button"
                onClick={() => void cart.refetch()}
                className="mt-2 font-medium text-[var(--shopnest-action)]"
              >
                Try again
              </button>
            </div>
          )}
          {!feedback.pending && item && (
            <div className={updating ? "invisible" : undefined}>
              <CartFeedbackOffer line={pricing?.lines?.find((line) => line.id === item.vendorOfferId)} />
            </div>
          )}
        </div>
        <footer className="shrink-0 border-t border-slate-100 px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:px-5">
          <div aria-live="polite" aria-busy={updating} className="mb-3 space-y-1">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">
                Cart total{' '}
                {!feedback.pending && <span className="text-xs">
                  ({itemCount} {itemCount === 1 ? 'item' : 'items'})
                </span>}
              </span>
              <span className="text-lg font-semibold tabular-nums">
                {feedback.pending || updating ? '—' : total !== undefined ? formatPrice(total) : 'See cart'}
              </span>
            </div>
            <div className="min-h-4 text-right text-xs text-emerald-700">
              {savings > 0 && <p className={updating ? 'invisible' : undefined}>You save {formatPrice(savings)} on this cart</p>}
            </div>
          </div>
          <button
            type="button"
            disabled={feedback.pending}
            onClick={onOpenCart}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--shopnest-action)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#006a9b] focus-visible:outline-none focus-visible:shadow-lg"
          >
            Review cart and checkout <ArrowRightIcon className="size-4" />
          </button>
          <button
            type="button"
            onClick={close}
            className="mt-2 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:bg-slate-50"
          >
            Continue shopping
          </button>
        </footer>
      </div>
    </dialog>
  );
}
