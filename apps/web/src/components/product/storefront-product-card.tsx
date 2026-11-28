'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { ToastMessage } from '@/components/ui/toast';
import { ProductPreviewModal } from './product-preview-modal';
import { ProductCard } from './product-card';
import { ProductCartControl } from './product-cart-control';
import { decodeProductText } from './product-text';
import { useProductCardActions } from './use-product-card-actions';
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
        beforeActions={beforeActions}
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
