'use client';

import { SellerVerificationBadge } from '@/components/product/seller-verification-badge';

type CartItemMetadataProps = {
  vendorName: string;
  verified?: boolean;
  brandName?: string | null;
  categoryName?: string | null;
  className?: string;
};

export function CartItemMetadata({ vendorName, verified, brandName, categoryName, className = '' }: CartItemMetadataProps) {
  return (
    <div className={className}>
      <p className="mt-1 flex min-w-0 items-center gap-1 text-slate-500">
        <span className="truncate">Sold by {vendorName}</span>
        {verified && <SellerVerificationBadge />}
      </p>
      {(brandName || categoryName) && (
        <p className="mt-2 line-clamp-2 text-slate-500">
          {brandName && (
            <>
              <span className="text-slate-400">Brand:</span>{' '}
              <span className="font-medium text-slate-700">{brandName}</span>
            </>
          )}
          {brandName && categoryName && <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>}
          {categoryName && (
            <>
              <span className="text-slate-400">Category:</span>{' '}
              <span className="font-medium text-slate-700">{categoryName}</span>
            </>
          )}
        </p>
      )}
    </div>
  );
}
