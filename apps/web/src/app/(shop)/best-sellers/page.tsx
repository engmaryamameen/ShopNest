import type { Metadata } from 'next';
import { ProductGrid } from '@/components/shop/product-grid';
import { StorefrontDataError, StorefrontEmptyState, StorefrontPage, StorefrontPagination } from '@/components/shop/storefront-page';
import { api } from '@/lib/api';
import { storefrontPage } from '@/lib/storefront-pagination';

export const metadata: Metadata = { title: 'Best sellers · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function BestSellersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = storefrontPage((await searchParams).page);
  const data = await api.listBestSellers(page, 20).catch(() => null);
  return (
    <StorefrontPage title="Best sellers" description="Explore available products ranked by paid orders and orders placed for cash on delivery.">
      {!data ? <StorefrontDataError href="/best-sellers" subject="best sellers" /> : (
        <>
          {data.items.length ? (
            <>
              <p className="mb-6 text-sm text-slate-500">{data.total.toLocaleString('en-US')} product{data.total === 1 ? '' : 's'}</p>
              <ProductGrid products={data.items} />
            </>
          ) : (
            <StorefrontEmptyState title={page > 1 ? 'You’ve reached the end' : 'No best sellers yet'} description={page > 1 ? 'Return to the first page or explore the shop.' : 'Products will appear here as customers place paid or cash-on-delivery orders.'} href={page > 1 ? '/best-sellers' : '/shop'} action={page > 1 ? 'First page' : 'Explore the shop'} />
          )}
          <StorefrontPagination href="/best-sellers" page={data.page} limit={data.limit} total={data.total} />
        </>
      )}
    </StorefrontPage>
  );
}
