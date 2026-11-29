'use client';

import { SellerVerificationBadge } from '@/components/product/seller-verification-badge';

type CartItemMetadataProps = {
  vendorName: string;
  verified?: boolean;
  brandName?: string | null;
  className?: string;
};

export function CartItemMetadata({ vendorName, verified, brandName, className = '' }: CartItemMetadataProps) {
  return (
    <div className={className}>
      {brandName && <p className="mt-1.5 line-clamp-1 text-sm font-medium leading-5 text-slate-600">{brandName}</p>}
      <p className={`${brandName ? 'mt-2' : 'mt-1.5'} flex min-w-0 items-center gap-1.5 text-[13px] leading-5 text-slate-500`}>
        <span className="truncate">Sold by {vendorName}</span>
        {verified && <SellerVerificationBadge />}
      </p>
    </div>
  );
}
