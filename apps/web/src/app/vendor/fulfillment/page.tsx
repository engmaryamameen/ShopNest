import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { VendorFulfillmentSettings } from '@/components/vendor/vendor-fulfillment-settings';

export const dynamic = 'force-dynamic';

export default async function FulfillmentPage() {
  const cookieHeader = (await cookies()).toString();
  try {
    const vendor = await api.vendorMe(cookieHeader);
    if (vendor.status !== 'APPROVED') redirect('/vendor');
    const [settings, offers] = await Promise.all([api.vendorFulfillment(cookieHeader), api.vendorListOffers(cookieHeader)]);
    return <VendorFulfillmentSettings initialSettings={settings} offers={offers} />;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) redirect('/vendor');
    throw error;
  }
}
