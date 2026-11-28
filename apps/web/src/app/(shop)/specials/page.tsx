import type { Metadata } from 'next';
import {
  StorefrontPage,
  StorefrontDataError,
  StorefrontEmptyState,
  StorefrontPagination,
} from '@/components/shop/storefront-page';
import { ProductGrid } from '@/components/shop/product-grid';
import { api } from '@/lib/api';
import { storefrontPage } from '@/lib/storefront-pagination';

export const metadata: Metadata = { title: 'Specials · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function SpecialsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = storefrontPage((await searchParams).page);
  const data = await api.listSpecials(page, 20).catch(() => null);
  return (
    <StorefrontPage
      title="Specials"
      description="Explore in-stock listings priced below their original listed price. Each product shows its current offer and availability."
    >
      {!data ? (
        <StorefrontDataError href="/specials" subject="specials" />
      ) : (
        <>
          {data.items.length === 0 ? (
            <StorefrontEmptyState
              title={page > 1 ? 'You’ve reached the end' : 'No reduced-price listings right now'}
              description={
                page > 1
                  ? 'Head back to the latest specials or keep exploring the shop.'
                  : 'You can still explore products across all departments and compare available seller offers.'
              }
              href={page > 1 ? '/specials' : '/shop'}
              action={page > 1 ? 'Latest specials' : 'Explore the shop'}
            />
          ) : (
            <>
              <p className="mb-6 text-sm text-slate-500">
                {data.total.toLocaleString('en-US')} product{data.total === 1 ? '' : 's'}
              </p>
              <ProductGrid products={data.items} />
            </>
          )}
          <StorefrontPagination
            href="/specials"
            page={data.page}
            limit={data.limit}
            total={data.total}
          />
        </>
      )}
    </StorefrontPage>
  );
}
