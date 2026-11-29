import type { Metadata } from 'next';
import { api } from '@/lib/api';
import { StorefrontDataError, StorefrontPage } from '@/components/shop/storefront-page';
import { BrandDirectory } from '@/components/shop/brand-directory';

export const metadata: Metadata = { title: 'Brands · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function BrandsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const initialSearch = typeof params.q === 'string' ? params.q.slice(0, 100) : '';
  const brands = await api.listStorefrontBrands().catch(() => null);
  return <StorefrontPage title="Brands" description="Find a familiar name or discover something new. Explore products available from each brand.">
    {brands ? <BrandDirectory brands={brands} initialSearch={initialSearch} /> : <StorefrontDataError href="/brands" subject="brands" />}
  </StorefrontPage>;
}
