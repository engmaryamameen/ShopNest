'use client';

import {
  ProductCartAddIcon,
  ProductDeleteIcon,
  ProductQuantityIcon,
} from '@/components/ui/icons/product-icons';
import { productCardActionClass } from './product-card.styles';

interface ProductCartControlProps {
  name: string;
  priceId?: string;
  cartQuantity?: number;
  maxQuantity?: number;
  cartPending?: boolean;
  cartLoading?: boolean;
  unavailable: boolean;
  chooseOptions?: boolean;
  addToCart: () => void;
  setCartQuantity?: (quantity: number) => void;
  removeFromCart?: () => void;
}

/** The same offer-specific controls are used in cards and the product preview. */
export function ProductCartControl({
  name,
  priceId,
  cartQuantity = 0,
  maxQuantity = 0,
  cartPending = false,
  cartLoading = false,
  unavailable,
  chooseOptions = false,
  addToCart,
  setCartQuantity,
  removeFromCart,
}: ProductCartControlProps) {
  const pending = cartPending || cartLoading;
  const controlClass =
    'grid h-11 w-8 shrink-0 place-items-center rounded-lg bg-transparent text-[var(--shopnest-action)] transition-colors duration-150 hover:text-sky-900 focus-visible:outline-none focus-visible:text-sky-900 disabled:cursor-default disabled:text-slate-300 motion-reduce:transition-none @min-[230px]/card:w-10';
  if (cartQuantity > 0)
    return (
      <div
        role="group"
        aria-label={`Cart controls for ${name}`}
        aria-busy={pending}
        className="flex h-11 w-full min-w-0 items-center rounded-lg border border-slate-200 bg-white"
      >
        <button
          type="button"
          aria-label={`Decrease quantity for ${name}`}
          onClick={() => setCartQuantity?.(Math.min(cartQuantity - 1, maxQuantity))}
          disabled={pending || cartQuantity <= 1 || maxQuantity < 1}
          className={controlClass}
        >
          <ProductQuantityIcon minus />
        </button>
        <output
          aria-label={`Quantity of ${name} in cart`}
          aria-live="polite"
          className="min-w-4 flex-1 text-center text-sm font-semibold tabular-nums text-slate-800"
        >
          {cartQuantity}
        </output>
        <button
          type="button"
          aria-label={`Increase quantity for ${name}`}
          title={
            cartQuantity >= maxQuantity ? 'Maximum available quantity reached' : 'Increase quantity'
          }
          onClick={() => setCartQuantity?.(cartQuantity + 1)}
          disabled={pending || cartQuantity >= maxQuantity}
          className={controlClass}
        >
          <ProductQuantityIcon />
        </button>
        <button
          type="button"
          aria-label={`Remove ${name} from cart`}
          title="Remove from cart"
          onClick={removeFromCart}
          disabled={pending}
          className="ml-0.5 grid h-11 w-8 shrink-0 cursor-pointer place-items-center rounded-lg border-none bg-transparent text-[#DC2626] transition-colors duration-150 hover:text-[#B91C1C] active:text-[#991B1B] focus-visible:outline-none focus-visible:text-[#B91C1C] disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none @min-[230px]/card:w-10"
        >
          <ProductDeleteIcon />
        </button>
      </div>
    );
  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={unavailable || pending}
      aria-busy={pending}
      aria-label={
        unavailable
          ? `${name} is unavailable`
          : chooseOptions
            ? `Choose options for ${name}`
            : `Add ${name} to cart`
      }
      aria-describedby={priceId}
      className={`${productCardActionClass} @max-[160px]/card:px-1`}
    >
      <span className="flex items-center justify-center gap-2 [&>svg]:hidden @min-[230px]/card:[&>svg]:block">
        {pending ? (
          <span
            aria-hidden="true"
            className="size-[18px] animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
          />
        ) : (
          <ProductCartAddIcon />
        )}
        <span className="whitespace-nowrap">
          {unavailable
            ? 'Unavailable'
            : cartLoading
              ? 'Loading…'
              : cartPending
                ? 'Adding…'
                : chooseOptions
                  ? 'Choose options'
                  : 'Add to cart'}
        </span>
      </span>
    </button>
  );
}
