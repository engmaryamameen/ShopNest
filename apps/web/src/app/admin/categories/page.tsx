import { cookies } from 'next/headers';
import { api } from '@/lib/api';
import { AdminCategoryList } from '@/components/admin/admin-category-list';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const categories = await api.adminListCategories(cookieHeader);

  return (
    <div className="mx-auto w-full max-w-[1440px]">
      <AdminCategoryList categories={categories} initialCategoryId={category} />
    </div>
  );
}
