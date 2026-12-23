'use client';

import { useEffect, useId, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/store/user.store';
import { api } from '@/lib/api';
import { CART_QUERY_KEY, useCartCount, type Cart } from '@/lib/use-cart';
import type { UserIdentity } from '@/store/user.store';
import { UtilityBar } from './nav/utility-bar';
import { PrimaryHeader } from './nav/primary-header';
import { NavigationDrawer } from './nav/navigation-drawer';
import type { HeaderCategory } from './nav/types';
import { useDeliveryLocation } from './nav/use-delivery-location';
import { LocationDialog } from './nav/location-dialog';
import { useCartFeedback } from '@/components/cart/cart-feedback-context';
import { usePathname } from 'next/navigation';
import { useToast } from '@/components/ui/toast';

export type { HeaderCategory };

export function NavBar({
  categories,
  initialUser,
}: {
  categories: HeaderCategory[];
  initialUser: UserIdentity | null;
}) {
  const router = useRouter();
  const notify = useToast();
  const queryClient = useQueryClient();
  const { user, setUser } = useUserStore();
  // Server profile data is refreshed after profile edits; keep it authoritative
  // so a photo or name change appears in the header immediately.
  const currentUser = user && initialUser ? { ...user, ...initialUser } : user ?? initialUser;
  // Keep offer controls and the header on the same authenticated identity after a reload.
  useEffect(() => {
    if (initialUser) {
      setUser(initialUser);
      const cached = queryClient.getQueryData<Cart | null>(CART_QUERY_KEY);
      if (cached && cached.userId !== initialUser.id) void queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
    }
  }, [initialUser, setUser, queryClient]);
  useEffect(() => {
    const cached = queryClient.getQueryData<Cart | null>(CART_QUERY_KEY);
    if (user && cached && cached.userId !== user.id) void queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
  }, [user?.id, queryClient]);
  const delivery = useDeliveryLocation(currentUser?.id);
  const cartCount = useCartCount();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { openCart } = useCartFeedback();
  const pathname = usePathname();
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('cart') !== 'open') return;
    url.searchParams.delete('cart');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    openCart();
  }, [pathname, openCart]);
  const menuId = useId();

  async function handleSignOut() {
    try {
      await api.logout();
      setUser(null);
      queryClient.removeQueries({ queryKey: CART_QUERY_KEY });
      notify({ title: 'Signed out', message: 'You have been signed out successfully.', tone: 'success', outsideDialog: true });
      const requiresAccount = pathname === '/orders' || pathname.startsWith('/orders/') || pathname === '/account' || pathname.startsWith('/account/');
      if (requiresAccount) router.push('/login');
      router.refresh();
    } catch {
      notify({ title: 'Could not sign out', message: 'Your session is still active. Please try again.', tone: 'error', outsideDialog: true });
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200 bg-white shadow-[0_1px_0_rgba(23,20,15,0.03)]">
      <UtilityBar />
      <PrimaryHeader
        categories={categories}
        currentUser={currentUser}
        cartCount={cartCount}
        onSignOut={handleSignOut}
        onOpenMenu={() => setDrawerOpen(true)}
        onOpenCart={openCart}
        menuOpen={drawerOpen}
        menuId={menuId}
        location={delivery.location}
        onChooseLocation={delivery.openDialog}
      />
      <LocationDialog
        open={delivery.open}
        currentLocation={delivery.location}
        userId={currentUser?.id}
        onClose={delivery.closeDialog}
        onSave={delivery.saveLocation}
      />
      <NavigationDrawer
        id={menuId}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        categories={categories}
      />
    </header>
  );
}
