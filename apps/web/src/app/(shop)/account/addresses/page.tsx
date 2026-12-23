import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { AddressBook } from '@/components/shop/address-book';

export const dynamic = 'force-dynamic';

export default async function AddressesPage() {
  const cookieHeader = (await cookies()).toString();

  let addresses;
  try {
    addresses = await api.listAddresses(cookieHeader);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      redirect('/login?returnTo=/account/addresses');
    }
    throw err;
  }

  return (
    <div>
      <AddressBook addresses={addresses} />
    </div>
  );
}
