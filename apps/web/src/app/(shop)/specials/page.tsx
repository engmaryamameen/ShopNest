import type { Metadata } from 'next';
import { Suspense } from 'react';
import { api } from '@/lib/api';
import { DiscoverySkeleton } from '@/components/shop/discovery/discovery-skeleton';
import { ProductDiscovery } from '@/components/shop/discovery/product-discovery';
import { discoveryParams, parseDiscoveryQuery } from '@/components/shop/discovery/discovery-query';

export const metadata: Metadata = { title: 'Specials · ShopNest' };
export const dynamic = 'force-dynamic';

export default async function SpecialsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  Object.entries(raw).forEach(([key, value]) => { if (typeof value === 'string') params.set(key, value); });
  const query = { ...parseDiscoveryQuery(params), discounted: 'true' };
  try {
    const [products, brands, categories, options] = await Promise.all([
      api.discoverProducts(discoveryParams(query)), api.listBrands(), api.listCategories(), api.productFilterOptions(),
    ]);
    return <Suspense fallback={<DiscoverySkeleton />}><ProductDiscovery specials categories={categories} brands={brands} vendors={options.vendors} maxPriceCents={options.maxPriceCents} initialQuery={query} initialProducts={products} /></Suspense>;
  } catch {
    return <section role="alert" className="mx-auto max-w-xl py-12"><h1 className="text-2xl font-semibold text-slate-900">Specials are temporarily unavailable</h1><p className="mt-3 text-slate-600">Please try again shortly.</p></section>;
  }
}
