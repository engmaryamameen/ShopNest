import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Cart } from '@/lib/use-cart';
import { CartView } from '@/components/shop/cart-view';
import type { CheckoutContact } from '@/lib/api-types';

export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  let cart: Cart;
  try {
    cart = await api.getCart(cookieHeader);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect('/login?returnTo=/checkout');
    }
    throw err;
  }

  let initialContact: CheckoutContact | undefined;
  let initialPostalCode = '';
  if (cart.userId) {
    try {
      const [identity, addresses] = await Promise.all([api.me(cookieHeader), api.listAddresses(cookieHeader)]);
      if (identity.user.id === cart.userId) {
        const address = addresses.find(item => item.isDefault);
        initialContact = {
          name: address?.fullName ?? '', email: identity.user.email, phone: address?.phone ?? '',
          address: address ? [address.line1, address.line2, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(', ') : '',
        };
        initialPostalCode = address?.postalCode ?? '';
      }
    } catch {
      // Checkout stays usable when saved details cannot be loaded.
    }
  }
  return <CartView initialCart={cart} initialContact={initialContact} initialPostalCode={initialPostalCode} />;
}
