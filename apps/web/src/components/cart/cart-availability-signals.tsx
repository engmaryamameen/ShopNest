import type { CartItem } from '@/lib/api-types';
import { ProductStatusBadge } from '@/components/product/product-status-badge';

export function CartAvailabilitySignals({ item, compact = false }: { item: CartItem; compact?: boolean }) {
  const remaining = item.stockQuantity;
  if (remaining > 5) return null;
  return <div className={`flex flex-wrap items-center gap-1.5 ${compact ? 'mt-1' : 'mt-2'}`}>
    {remaining <= 0 ? <ProductStatusBadge kind="out">Out of stock</ProductStatusBadge> : remaining <= 5 ? <ProductStatusBadge kind="onlyLeft">Only {remaining} left</ProductStatusBadge> : null}
  </div>;
}
