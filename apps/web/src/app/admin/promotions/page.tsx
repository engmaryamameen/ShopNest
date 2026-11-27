import { cookies } from 'next/headers';
import { api } from '@/lib/api';
import { PromotionsManager } from '@/components/shared/promotions-manager';
import { AdminSearchFocus } from '@/components/admin/admin-search-focus';

export const dynamic = 'force-dynamic';

export default async function AdminPromotionsPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string }>;
}) {
  const { focus } = await searchParams;
  const cookieHeader = (await cookies()).toString();
  const promotions = await api.adminListPromotions(cookieHeader);

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Promotions</h1>
      <AdminSearchFocus active={!!focus} clearHref="/admin/promotions" />
      <PromotionsManager
        promotions={focus ? promotions.filter((item) => item.id === focus) : promotions}
        scope="admin"
      />
    </div>
  );
}
