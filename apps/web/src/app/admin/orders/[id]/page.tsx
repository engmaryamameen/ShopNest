import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { OrderStatus } from '@/lib/api-types';
import { AdminOrderStatusForm } from '@/components/admin/admin-order-status-form';
import { formatPrice } from '@/lib/format-price';

export const dynamic = 'force-dynamic';

interface Order {
  id: string;
  status: string;
  totalCents: number;
  createdAt: string;
  checkoutEmail?: string | null;
  user?: { id: string; email: string };
  items: Array<{
    id: string;
    productName: string;
    productSlug: string;
    quantity: number;
    unitPriceCents: number;
  }>;
  vendorOrders: Array<{ id: string; status: OrderStatus; vendor: { name: string }; fulfillmentSnapshot?: { method: 'DELIVERY' | 'PICKUP'; name?: string } | null }>;
  statusHistory: Array<{
    id: string;
    fromStatus: string;
    toStatus: string;
    createdAt: string;
  }>;
}

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  let order: Order;
  try {
    order = (await api.adminGetOrder(id, cookieHeader)) as Order;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  }

  // Mirrors apps/api/src/orders/order-state-machine.ts's admin transition
  // table. Duplicated here (not derived from the API) — tracked as a known
  // cleanup item, not fixed in this pass: see DECISIONS.md / the retain-vs-
  // refactor list in the architecture plan.
  const nextStatuses: Record<OrderStatus, Exclude<OrderStatus, 'READY_FOR_PICKUP'>[]> = {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['SHIPPED', 'CANCELLED'],
    READY_FOR_PICKUP: [],
    SHIPPED: ['DELIVERED'],
    DELIVERED: [],
    CANCELLED: [],
  };

  const available = (nextStatuses[order.status as OrderStatus] ?? []).filter(status => status !== 'SHIPPED' || !order.vendorOrders.some(group => group.fulfillmentSnapshot?.method === 'PICKUP'));

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Order #{order.id.slice(0, 8).toUpperCase()}</h1>
          {(order.checkoutEmail || order.user?.email) && <p className="text-gray-500 mt-1">{order.checkoutEmail ?? order.user?.email}</p>}
        </div>
        <span className="px-4 py-1.5 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800">
          {order.status.replaceAll('_', ' ')}
        </span>
      </div>

      <section className="mb-6 rounded-xl border border-gray-200 bg-white p-6" aria-label="Fulfillment by seller">
        <h2 className="font-semibold text-gray-900">Fulfillment by seller</h2>
        <ul className="mt-3 space-y-2 text-sm text-gray-600">{order.vendorOrders.map(group => <li key={group.id}>{group.vendor.name}: {group.fulfillmentSnapshot?.method === 'PICKUP' ? `Pickup at ${group.fulfillmentSnapshot.name ?? 'selected location'}` : group.fulfillmentSnapshot?.method === 'DELIVERY' ? 'Delivery' : 'Fulfillment not specified'} · {group.status.replaceAll('_', ' ')}</li>)}</ul>
      </section>
      {/* Items */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
        <div className="px-6 py-4 border-b font-semibold text-gray-900">Items</div>
        <div className="divide-y">
          {order.items.map((item) => (
            <div key={item.id} className="px-6 py-4 flex justify-between">
              <div>
                <p className="font-medium text-gray-900">{item.productName}</p>
                <p className="text-sm text-gray-500">× {item.quantity}</p>
              </div>
              <p className="font-medium">{formatPrice(item.unitPriceCents * item.quantity)}</p>
            </div>
          ))}
          <div className="px-6 py-4 flex justify-between bg-gray-50 font-bold">
            <span>Total</span>
            <span>{formatPrice(order.totalCents)}</span>
          </div>
        </div>
      </div>

      {/* Status update */}
      {available.length > 0 && (
        <AdminOrderStatusForm orderId={order.id} availableStatuses={available} />
      )}

      {/* Status history */}
      {order.statusHistory.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mt-6">
          <div className="px-6 py-4 border-b font-semibold text-gray-900">Status History</div>
          <div className="divide-y">
            {order.statusHistory.map((h) => (
              <div key={h.id} className="px-6 py-3 flex justify-between text-sm">
                <span className="text-gray-600">{h.fromStatus.replaceAll('_', ' ')} → {h.toStatus.replaceAll('_', ' ')}</span>
                <span className="text-gray-400">{new Date(h.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
