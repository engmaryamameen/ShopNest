import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Cart } from '@/lib/use-cart';
import { CartView } from '@/components/shop/cart-view';
import type { AddressResponse, CheckoutContact } from '@/lib/api-types';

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
  let initialAddresses: AddressResponse[] = [];
  let initialPostalCode = '';
  let authenticatedUserId: string | undefined;
  try {
    const identity = await api.me(cookieHeader);
    authenticatedUserId = identity.user.id;
    try {
      initialAddresses = await api.listAddresses(cookieHeader);
    } catch {
      // Email prefill should still work when the address book is temporarily unavailable.
    }
    const address = initialAddresses.find(item => item.isDefault) ?? initialAddresses[0];
    initialContact = {
      name: address?.fullName ?? identity.user.fullName ?? '', email: identity.user.email, phone: address?.phone ?? '',
      address: address ? [address.line1, address.line2, address.city, address.state, address.postalCode, address.country].filter(Boolean).join(', ') : '',
    };
    initialPostalCode = address?.postalCode ?? '';
  } catch {
    // Guest checkout stays usable when there is no authenticated profile.
  }
  return <CartView initialCart={cart} authenticatedUserId={authenticatedUserId} initialContact={initialContact} initialPostalCode={initialPostalCode} initialAddresses={initialAddresses} />;
}
