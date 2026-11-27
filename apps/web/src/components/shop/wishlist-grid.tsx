'use client';

import Link from 'next/link';
import type { WishlistItemResponse } from '@/lib/api-types';
import { StorefrontProductCard } from '@/components/product/storefront-product-card';
import { ProductGridLayout } from '@/components/product/product-grid-layout';

export function WishlistGrid({ items }: { items: WishlistItemResponse[] }) {
  if (items.length === 0) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">Your wishlist is empty.</p>
        <Link
          href="/shop"
          className="mt-3 inline-block text-indigo-600 hover:text-indigo-700 font-medium"
        >
          Browse products →
        </Link>
      </div>
    );
  }
  return (
    <ProductGridLayout>
      {items.map((product) => (
        <StorefrontProductCard key={product.id} product={product} showCategory initiallySaved />
      ))}
    </ProductGridLayout>
  );
}
