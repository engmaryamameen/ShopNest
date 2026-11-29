import { cookies } from 'next/headers';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format-price';

export const dynamic = 'force-dynamic';

interface Order {
  id: string;
  status: string;
  totalCents: number;
  createdAt: string;
  checkoutEmail?: string | null;
  user?: { id: string; email: string };
  items: Array<{ productName: string; quantity: number }>;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  SHIPPED: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const orders = (await api.adminListOrders(params.status, cookieHeader)) as Order[];

  return (
    <div>
      <p>Current checkout payments are simulated; no money is charged.</p>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
        <div className="flex gap-2">
          {['', 'PENDING', 'CONFIRMED', 'READY_FOR_PICKUP', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
            <Link
              key={s || 'all'}
              href={s ? `?status=${s}` : '/admin/orders'}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                (params.status ?? '') === s
                  ? 'shopnest-primary'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {s ? s.replaceAll('_', ' ') : 'All'}
            </Link>
          ))}
        </div>
      </div>

      {orders.length === 0 ? (
        <p className="text-gray-500">No orders found.</p>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Order</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Customer</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Items</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Total</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Date</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-mono text-gray-600">
                    #{order.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{order.checkoutEmail ?? order.user?.email ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {order.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium">{formatPrice(order.totalCents)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order.status] ?? 'bg-gray-100'}`}>
                      {order.status.replaceAll('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <Link href={`/admin/orders/${order.id}`} className="text-indigo-600 hover:text-indigo-700 text-sm font-medium">
                      Manage
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
