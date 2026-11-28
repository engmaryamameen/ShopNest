'use client';

import { useCartOfferActions } from '@/lib/use-cart-offer-actions';
import { ProductCartControl } from './product-cart-control';
import { formatPrice } from '@/lib/format-price';
import type { ProductVendorOfferResponse } from '@/lib/api-types';

export function OffersList({
  offers,
  productUrl,
  product,
}: {
  offers: ProductVendorOfferResponse[];
  productUrl: string;
  product?: { name: string; imageUrl: string | null };
}) {
  const sorted = [...offers].sort((a, b) => a.priceCents - b.priceCents);

  return (
    <div className="border border-gray-200 rounded-xl divide-y divide-gray-100">
      {sorted.map((offer, i) => (
        <OfferRow key={offer.id} offer={offer} isBuyBox={i === 0} productUrl={productUrl} product={product} />
      ))}
    </div>
  );
}

function OfferRow({
  offer,
  isBuyBox,
  productUrl,
  product,
}: {
  offer: ProductVendorOfferResponse;
  isBuyBox: boolean;
  productUrl: string;
  product?: { name: string; imageUrl: string | null };
}) {
  const cart = useCartOfferActions({
    offerId: offer.id,
    stockQuantity: offer.stockQuantity,
    returnTo: productUrl,
    preview: product ? { ...product, vendorName: offer.vendor.name } : undefined,
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-4">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900">{offer.vendor.name}</span>
          {isBuyBox && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              Best price
            </span>
          )}
          {offer.condition !== 'NEW' && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
              {offer.condition}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500 mt-0.5">
          {offer.variantLabel && <span className="mr-2">{offer.variantLabel} ·</span>}
          {offer.stockQuantity > 0 ? `${offer.stockQuantity} in stock` : 'Out of stock'}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="font-bold text-gray-900">{formatPrice(offer.priceCents)}</p>
          {offer.compareAtPriceCents && offer.compareAtPriceCents > offer.priceCents && (
            <p className="text-xs text-gray-400 line-through">
              {formatPrice(offer.compareAtPriceCents)}
            </p>
          )}
        </div>
        <div className="@container/card w-[220px] max-w-full">
          <ProductCartControl
            name={`offer from ${offer.vendor.name}`}
            unavailable={offer.stockQuantity < 1}
            {...cart}
          />
        </div>
      </div>
    </div>
  );
}
