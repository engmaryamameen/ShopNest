import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { OrdersList } from '@/components/shop/account/orders-list';
import { api, ApiError } from '@/lib/api';
import type { OrderResponse } from '@/lib/api-types';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const cookieHeader = (await cookies()).toString();
  let orders: OrderResponse[];
  try {
    orders = await api.listOrders(cookieHeader);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login?returnTo=/orders');
    throw error;
  }
  const deliveredSlugs = [...new Set(orders.flatMap(order => order.items.filter(item => order.vendorOrders.some(group => group.id === item.vendorOrderId && group.status === 'DELIVERED')).map(item => item.productSlug)).filter(Boolean))];
  const eligibility = await Promise.all(deliveredSlugs.map(async slug => {
    try { return { slug, result: await api.reviewEligibility(slug, cookieHeader) }; }
    catch { return null; }
  }));
  const reviewable = eligibility.flatMap(entry => {
    if (!entry?.result.eligible) return [];
    const item = orders.flatMap(order => order.items).find(candidate => candidate.id === entry.result.orderItemId);
    return item ? [item] : [];
  });
  return <OrdersList orders={orders} reviewable={reviewable} />;
}
