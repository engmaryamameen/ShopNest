'use client';

import { usePathname } from 'next/navigation';
import { ProductCartControl } from '@/components/product/product-cart-control';
import { useCartOfferActions } from '@/lib/use-cart-offer-actions';

interface AddToCartButtonProps {
  name: string;
  offerId: string | null;
  stockQuantity: number;
}

export function AddToCartButton({ name, offerId, stockQuantity }: AddToCartButtonProps) {
  const pathname = usePathname();
  const cart = useCartOfferActions({ offerId, stockQuantity, returnTo: pathname });
  return (
    <div className="@container/card w-full">
      <ProductCartControl name={name} unavailable={!offerId || stockQuantity < 1} {...cart} />
    </div>
  );
}
