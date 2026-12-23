import { cookies } from 'next/headers';

import { HomeHero } from '@/components/home/home-hero';
import { getHeroFeatures } from '@/components/home/get-hero-features';
import { HomeDeals } from '@/components/home/home-deals';
import { HomeProductRail } from '@/components/home/home-product-rail';
import { getHeroPromotions } from '@/components/home/get-hero-promotions';
import { CategoryBrowser } from '@/components/home/category-browser';
import { NavBar, type HeaderCategory } from '@/components/shop/nav-bar';
import { api } from '@/lib/api';
import type { UserIdentity } from '@/store/user.store';
import { ProductSection } from '@/components/product/product-section';
import { ProductCardData } from '@/components/product/product.types';
import { NewArrivals } from '@/components/home/new-arrival';
import { BestSellers } from '@/components/home/best-sellers';
import { LimitedTimeDeals } from '@/components/home/limited-time-deals';
import { ServiceBenefits } from '@/components/home/service-benefits';
import { CustomerReviews } from '@/components/home/customer-reviews';
import { StorefrontFooter } from '@/components/shop/storefront-footer';
import { ServerUnavailable } from '@/components/shop/server-unavailable';
import { PersonalRecommendations } from '@/components/home/personal-recommendations';

export const dynamic = 'force-dynamic';

export default async function RootPage() {
  let categories: HeaderCategory[] = [];
  let products: ProductCardData[] = [];
  let initialUser: UserIdentity | null = null;

  const cookieHeader = (await cookies()).toString();

  const [categoriesResult, productsResult, userResult, featuresResult, promotionsResult, recentSubcategoriesResult, bestSellersResult, limitedDealsResult, reviewsResult] = await Promise.allSettled([
    api.listCategories(),
    api.listProducts({
      page: 1,
      limit: 16,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    }),
    cookieHeader ? api.me(cookieHeader) : Promise.resolve(null),
    getHeroFeatures(),
    getHeroPromotions(),
    api.recentSubcategories(),
    api.listBestSellers(1, 6),
    api.listLimitedTimeDeals(1, 8),
    api.storefrontReviews(1, 12),
  ]);

  if (categoriesResult.status === 'fulfilled') {
    categories = categoriesResult.value as HeaderCategory[];
  }

  if (productsResult.status === 'fulfilled') {
    products = productsResult.value.items as ProductCardData[];
  }

  if (userResult.status === 'fulfilled' && userResult.value) {
    initialUser = userResult.value.user as UserIdentity;
  }

  const serverUnavailable = [categoriesResult, productsResult, bestSellersResult].some(
    (result) => result.status === 'rejected',
  );

  if (serverUnavailable) {
    return <ServerUnavailable categories={categories} initialUser={initialUser} />;
  }

  return (
    <div className="min-h-screen bg-white ">
      <NavBar categories={categories} initialUser={initialUser} />
      <main className="px-4 flex flex-col sm:px-6 lg:px-8 gap-6 font-lato lg:gap-[60px]">
        <div className="flex min-w-0 flex-col gap-6 lg:gap-[60px]">
          <HomeHero
            categories={categories}
            features={featuresResult.status === 'fulfilled' ? featuresResult.value : { gaming: [] }}
            promotions={promotionsResult.status === 'fulfilled' ? promotionsResult.value : {}}
          />
          <HomeDeals products={featuresResult.status === 'fulfilled' ? featuresResult.value.discountedOffers ?? [] : []} />
        </div>
        <CategoryBrowser categories={categories} />
        <PersonalRecommendations />
        <BestSellers products={bestSellersResult.status === 'fulfilled' ? bestSellersResult.value.items : null} />
        <HomeProductRail
          title={<>From <span className="text-[var(--shopnest-action)]">ShopNest</span></>}
          products={products.slice(0, 8)}
          href="/shop"
          linkLabel="View all products from ShopNest"
          desktopNavigation
          emptyMessage={productsResult.status === 'rejected' ? 'Products are temporarily unavailable. Please try again later.' : 'No products are currently available.'}
        />
        <NewArrivals categories={recentSubcategoriesResult.status === 'fulfilled' ? recentSubcategoriesResult.value : []} />
        <LimitedTimeDeals deals={limitedDealsResult.status === 'fulfilled' ? limitedDealsResult.value.items : []} />
        <ServiceBenefits />
        <ProductSection
          products={products.slice(8)}
          viewAllHref="/shop"
        />
        <CustomerReviews reviews={reviewsResult.status === 'fulfilled' ? reviewsResult.value.items : []} initialAuthenticated={!!initialUser} />
      </main>
      <StorefrontFooter categories={categories} />
    </div>
  );
}
