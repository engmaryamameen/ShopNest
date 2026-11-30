import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api } from '@/lib/api';
import { VendorFulfillmentSettings } from '@/components/vendor/vendor-fulfillment-settings';

export const dynamic = 'force-dynamic';

export default async function AdminFulfillmentPage() {
  const cookieHeader = (await cookies()).toString();
  const { user } = await api.me(cookieHeader);
  if (user.role !== 'SUPER_ADMIN') redirect('/admin');
  const { settings, offers } = await api.adminFulfillment(cookieHeader);
  return <VendorFulfillmentSettings initialSettings={settings} offers={offers} platformManaged />;
}
