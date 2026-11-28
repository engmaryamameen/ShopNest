'use client';

import { usePathname } from 'next/navigation';
import { ProductCartControl } from '@/components/product/product-cart-control';
import { useCartOfferActions } from '@/lib/use-cart-offer-actions';

interface AddToCartButtonProps {
  name: string;
  offerId: string | null;
  stockQuantity: number;
  imageUrl?: string | null;
  vendorName?: string | null;
}

export function AddToCartButton({ name, offerId, stockQuantity, imageUrl, vendorName }: AddToCartButtonProps) {
  const pathname = usePathname();
  const cart = useCartOfferActions({ offerId, stockQuantity, returnTo: pathname, preview: { name, imageUrl, vendorName } });
  return (
    <div className="@container/card w-full">
      <ProductCartControl name={name} unavailable={!offerId || stockQuantity < 1} {...cart} />
    </div>
  );
}
