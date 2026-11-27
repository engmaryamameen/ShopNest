'use client';

import Link from 'next/link';
import type { ProductCardResponse } from '@/lib/api-types';
import { ProductCard } from '@/components/product/product-card';
import { decodeProductText } from '@/components/product/product-text';
import { Checkbox } from '@/components/ui/checkbox';
import { ResponsiveMenu } from '@/components/ui/responsive-menu';
import { ProductMoreIcon } from '@/components/ui/icons/product-icons';
import { EditIcon } from '@/components/ui/icons/edit-icon';

const statusLabels = { PUBLISHED: 'Published', DRAFT: 'Draft', ARCHIVED: 'Archived' } as const;
const statusColors = {
  PUBLISHED: 'text-emerald-700',
  DRAFT: 'text-amber-700',
  ARCHIVED: 'text-slate-500',
} as const;
const menuItem =
  'block w-full rounded-md px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]';

export function AdminProductCard({
  product,
  selected = false,
  pending,
  onSelect,
  onEdit,
  onDetails,
  onArchive,
}: {
  product: ProductCardResponse;
  selected?: boolean;
  pending: boolean;
  onSelect?: (selected: boolean) => void;
  onEdit: () => void;
  onDetails: () => void;
  onArchive: () => void;
}) {
  const name = decodeProductText(product.name);
  return (
    <ProductCard
      product={product}
      selected={selected}
      showCategory
      onOpen={onDetails}
      priceAvailable={!!product.offerId}
      mediaStart={
        onSelect && (
          <label className="flex size-9 [@media(pointer:coarse)]:size-10 cursor-pointer items-center justify-center rounded-md bg-white/95">
            <Checkbox
              aria-label={`Select ${name}`}
              checked={selected}
              onChange={(event) => onSelect(event.target.checked)}
            />
          </label>
        )
      }
      mediaEnd={
        <ResponsiveMenu
          portal
          className="[&>button]:rounded-full [&>button]:focus-visible:outline-2 [&>button]:focus-visible:outline-offset-2 [&>button]:focus-visible:outline-[var(--shopnest-action)]"
          label={`Actions for ${name}`}
          trigger={
            <span className="flex size-9 [@media(pointer:coarse)]:size-10 items-center justify-center rounded-full bg-white/95 text-slate-500 hover:text-[var(--shopnest-action)]">
              <ProductMoreIcon />
            </span>
          }
        >
          {(close) => (
            <div className="min-w-44">
              <button
                type="button"
                className={menuItem}
                onClick={() => {
                  close();
                  onDetails();
                }}
              >
                View details
              </button>
              {product.publishStatus === 'PUBLISHED' && (
                <Link href={`/products/${product.slug}`} className={menuItem} onClick={close}>
                  View on storefront
                </Link>
              )}
              {product.publishStatus !== 'ARCHIVED' && (
                <button
                  type="button"
                  disabled={pending}
                  className={`${menuItem} text-red-700 disabled:opacity-50`}
                  onClick={() => {
                    close();
                    onArchive();
                  }}
                >
                  Archive product
                </button>
              )}
            </div>
          )}
        </ResponsiveMenu>
      }
      badge={
        <span
          className={`inline-flex items-center gap-1.5 rounded bg-white/95 px-2 py-1 text-[10px] font-medium leading-4 shadow-[0_1px_4px_rgb(15_23_42/5%)] ${statusColors[product.publishStatus]}`}
        >
          <span className="size-1.5 rounded-full bg-current" />
          {statusLabels[product.publishStatus]}
        </span>
      }
      availability={
        product.offerId
          ? `${product.stockQuantity.toLocaleString('en-US')} in stock`
          : 'No active offer'
      }
      actions={
        <button
          type="button"
          aria-label={`Edit ${name}`}
          onClick={onEdit}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-50 px-3 py-2.5 text-xs font-semibold text-[var(--shopnest-action)] transition-colors hover:bg-sky-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] motion-reduce:transition-none sm:text-sm"
        >
          <EditIcon />
          Edit product
        </button>
      }
    />
  );
}
