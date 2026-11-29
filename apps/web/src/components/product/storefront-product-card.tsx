'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { ToastMessage } from '@/components/ui/toast';
import { ProductPreviewModal } from './product-preview-modal';
import { ProductCard } from './product-card';
import { ProductCartControl } from './product-cart-control';
import { decodeProductText } from './product-text';
import { useProductCardActions } from './use-product-card-actions';
import { useCart } from '@/lib/use-cart';
import { useCartFeedback } from '@/components/cart/cart-feedback-context';
import type { ProductCardData } from './product.types';

export function StorefrontProductCard({
  product,
  priority = false,
  initiallySaved = false,
  beforeActions,
}: {
  product: ProductCardData;
  priority?: boolean;
  initiallySaved?: boolean;
  beforeActions?: ReactNode;
}) {
  const cart = useProductCardActions(product, initiallySaved);
  const cartData = useCart();
  const { openCart } = useCartFeedback();
  const otherQuantity = cart.cartLoading ? 0 : (cartData.data?.items ?? [])
    .filter((item) => item.vendorOfferId !== product.offerId && item.product?.id === product.id)
    .reduce((sum, item) => sum + item.quantity, 0);
  const priceId = useId();
  const [previewOpen, setPreviewOpen] = useState(false);
  const name = decodeProductText(product.name);
  const unavailable = product.stockQuantity <= 0 || !product.offerId;
  return (
    <>
      <ProductCard
        product={product}
        priority={priority}
        onOpen={() => setPreviewOpen(true)}
        priceId={priceId}
        compactActions={cart.cartQuantity > 0}
        beforeActions={beforeActions || otherQuantity > 0 ? <>{beforeActions}{otherQuantity > 0 && <button type="button" onClick={openCart} className="block text-xs font-semibold text-[var(--shopnest-action)] hover:underline">{otherQuantity} {cart.cartQuantity ? 'other ' : ''}in cart · View cart</button>}</> : undefined}
        availability={
          initiallySaved ? (
            <button
              type="button"
              onClick={cart.toggleWishlist}
              disabled={cart.wishlistPending}
              className="text-[var(--shopnest-action)] hover:underline focus-visible:outline-none"
            >
              Remove from wishlist
            </button>
          ) : unavailable ? (
            'Unavailable'
          ) : undefined
        }
        actions={
          <ProductCartControl
            {...cart}
            name={name}
            priceId={priceId}
            unavailable={unavailable}
            chooseOptions={product.hasVariants}
            addToCart={() => (product.hasVariants ? setPreviewOpen(true) : cart.addToCart())}
          />
        }
      />
      {previewOpen && (
        <ProductPreviewModal product={product} onClose={() => setPreviewOpen(false)} />
      )}
      {cart.notice && <ToastMessage {...cart.notice} />}
    </>
  );
}
