import type { HeaderCategory } from '@/components/shop/nav/types';
import { NavBar } from '@/components/shop/nav-bar';
import { StorefrontFooter } from '@/components/shop/storefront-footer';

export function ServerUnavailable({ categories = [], initialUser = null }: {
  categories?: HeaderCategory[];
  initialUser?: import('@/store/user.store').UserIdentity | null;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <NavBar categories={categories} initialUser={initialUser} />
      <main className="flex flex-1 items-center justify-center px-4 py-16 font-lato sm:px-6">
        <ServerUnavailableMessage />
      </main>
      <StorefrontFooter categories={categories} />
    </div>
  );
}

export function ServerUnavailableMessage() {
  return <section role="alert" className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-12">
    <div aria-hidden="true" className="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-amber-700"><span className="text-2xl">!</span></div>
    <h1 className="mt-5 text-2xl font-bold text-slate-900">ShopNest server is unavailable</h1>
    <p className="mt-3 text-slate-600">We can’t connect to the ShopNest server right now. Please try again in a few minutes.</p>
    <form method="get"><button type="submit" className="mt-7 rounded-lg bg-[var(--shopnest-action)] px-5 py-3 font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">Try again</button></form>
  </section>;
}
