import { NavBar } from '@/components/shop/nav-bar';
import { StorefrontFooter } from '@/components/shop/storefront-footer';
import type { HeaderCategory } from '@/components/shop/nav-bar';
import { api } from '@/lib/api';
import { cookies } from 'next/headers';
import type { UserIdentity } from '@/store/user.store';
import { ServerUnavailableMessage } from '@/components/shop/server-unavailable';
import { AccountRouteShell } from '@/components/shop/account/account-route-shell';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  let categories: HeaderCategory[] = [];
  let initialUser: UserIdentity | null = null;
  const cookieHeader = (await cookies()).toString();

  const [categoriesResult, userResult] = await Promise.allSettled([
    api.listCategories(),
    cookieHeader ? api.me(cookieHeader) : Promise.resolve(null),
  ]);

  if (categoriesResult.status === 'fulfilled') {
    categories = categoriesResult.value as HeaderCategory[];
  }
  if (userResult.status === 'fulfilled' && userResult.value) {
    initialUser = userResult.value.user as UserIdentity;
  }
  let vendorStatus: string | null = null;
  if (initialUser) {
    try { vendorStatus = (await api.vendorMe(cookieHeader)).status; } catch { /* Customer has not applied to sell yet. */ }
  }

  const categoriesUnavailable = categoriesResult.status === 'rejected';

  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      <NavBar categories={categories} initialUser={initialUser} />
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AccountRouteShell user={initialUser} vendorStatus={vendorStatus}>
          {categoriesUnavailable ? <div className="flex min-h-[calc(100vh-280px)] items-center justify-center"><ServerUnavailableMessage /></div> : children}
        </AccountRouteShell>
      </main>
      <StorefrontFooter categories={categories} />
    </div>
  );
}
