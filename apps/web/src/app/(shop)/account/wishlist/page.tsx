import { AccountPageHeader } from '@/components/shop/account/account-page-header';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { WishlistGrid } from '@/components/shop/wishlist-grid';

export const dynamic = 'force-dynamic';

export default async function WishlistPage() {
  const cookieHeader = (await cookies()).toString();

  let items;
  try {
    items = await api.listWishlist(cookieHeader);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect('/login?returnTo=/account/wishlist');
    }
    throw err;
  }

  return (
    <div>
      <AccountPageHeader title="Wishlist" description="Find your saved items here." />
      <WishlistGrid items={items} />
    </div>
  );
}
