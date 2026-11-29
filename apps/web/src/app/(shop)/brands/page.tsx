import type { Metadata } from 'next';
import { api } from '@/lib/api';
import { StorefrontBreadcrumb, StorefrontDataError } from '@/components/shop/storefront-page';
import { BrandDirectory } from '@/components/shop/brand-directory';

export const metadata: Metadata = { title: 'Brands · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function BrandsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const initialSearch = typeof params.q === 'string' ? params.q.slice(0, 100) : '';
  const brands = await api.listStorefrontBrands().catch(() => null);
  return <div className="mx-auto max-w-6xl font-lato">
    <StorefrontBreadcrumb title="Brands" />
    {brands ? <BrandDirectory brands={brands} initialSearch={initialSearch} /> : <StorefrontDataError href="/brands" subject="brands" />}
  </div>;
}
