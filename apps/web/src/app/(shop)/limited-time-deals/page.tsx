import type { Metadata } from 'next';
import { LimitedTimeDealGrid } from '@/components/home/limited-time-deals';
import { StorefrontDataError, StorefrontEmptyState, StorefrontPage, StorefrontPagination } from '@/components/shop/storefront-page';
import { api } from '@/lib/api';
import { storefrontPage } from '@/lib/storefront-pagination';

export const metadata: Metadata = { title: 'Limited-time deals · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function LimitedTimeDealsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = storefrontPage((await searchParams).page);
  const data = await api.listLimitedTimeDeals(page, 20).catch(() => null);
  return (
    <StorefrontPage title="Limited-time Deals" description="Explore current offers with a scheduled end date.">
      {!data ? <StorefrontDataError href="/limited-time-deals" subject="limited-time deals" /> : (
        <>
          {data.items.length ? <LimitedTimeDealGrid deals={data.items} /> : (
            <StorefrontEmptyState title={page > 1 ? 'You’ve reached the end' : 'No limited-time deals right now'} description={page > 1 ? 'Return to the first page or explore the shop.' : 'Check back for new timed offers, or explore current products.'} href={page > 1 ? '/limited-time-deals' : '/shop'} action={page > 1 ? 'First page' : 'Explore the shop'} />
          )}
          <StorefrontPagination href="/limited-time-deals" page={data.page} limit={data.limit} total={data.total} />
        </>
      )}
    </StorefrontPage>
  );
}
