import { cookies } from 'next/headers';
import { api } from '@/lib/api';
import { ReturnsQueue } from '@/components/shared/returns-queue';
import { AdminSearchFocus } from '@/components/admin/admin-search-focus';

export const dynamic = 'force-dynamic';

export default async function AdminReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string }>;
}) {
  const { focus } = await searchParams;
  const cookieHeader = (await cookies()).toString();
  const returns = await api.adminListReturns(undefined, cookieHeader);

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Returns</h1>
      <AdminSearchFocus active={!!focus} clearHref="/admin/returns" />
      <ReturnsQueue
        returns={focus ? returns.filter((item) => item.id === focus) : returns}
        scope="admin"
        showVendor
      />
    </div>
  );
}
