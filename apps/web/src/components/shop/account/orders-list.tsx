import { AccountPageHeader } from './account-page-header';
import Link from 'next/link';
import { ArrowRightIcon, PackageIcon } from '@/assets/icons';
import { formatPrice } from '@/lib/format-price';
import { OrderItemImage } from './order-item-image';
import type { OrderResponse, OrderStatus } from '@/lib/api-types';

const statusLabels: Record<OrderStatus, string> = {
  PENDING: 'Order received', CONFIRMED: 'Confirmed', READY_FOR_PICKUP: 'Ready for pickup',
  SHIPPED: 'On the way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};
const statusColors: Record<OrderStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-800', CONFIRMED: 'bg-sky-50 text-sky-800',
  READY_FOR_PICKUP: 'bg-indigo-50 text-indigo-800', SHIPPED: 'bg-violet-50 text-violet-800',
  DELIVERED: 'bg-emerald-50 text-emerald-800', CANCELLED: 'bg-slate-100 text-slate-700',
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
}

function OrderRow({ order }: { order: OrderResponse }) {
  const items = order.items.slice(0, 4);
  const units = order.items.reduce((count, item) => count + item.quantity, 0);
  return <Link scroll={false} href={`/orders/${order.id}`} className="group grid grid-cols-[minmax(110px,0.9fr)_minmax(300px,2fr)_minmax(115px,1fr)_auto] items-center gap-4 border-t border-slate-100 px-4 py-4 transition-colors hover:bg-sky-50/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-700 sm:px-6">
    <div><span className="text-sm font-medium text-slate-800">{formatDate(order.createdAt)}</span><span className="mt-1 block text-xs text-slate-500">#{order.id.slice(0, 8).toUpperCase()}</span></div>
    <div className="flex min-w-0 items-center gap-2"><div className="flex shrink-0 gap-1.5">{items.map(item => <OrderItemImage key={item.id} src={item.imageUrl} />)}</div>{order.items.length > items.length && <span className="text-xs text-slate-500">+{order.items.length - items.length}</span>}<span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{items[0]?.productName ?? 'Product details unavailable'}</span><span className="mt-1 block text-xs text-slate-500">{units} {units === 1 ? 'item' : 'items'}{order.items.length > 1 ? ` · ${order.items.length} products` : ''}</span><span className="sr-only">{order.items.slice(1).map(item => item.productName).join(', ')}</span></span></div>
    <div><span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${statusColors[order.status] ?? 'bg-slate-100 text-slate-700'}`}>{statusLabels[order.status] ?? 'Status unavailable'}</span></div>
    <div className="flex items-center justify-between gap-4 sm:justify-end"><span className="font-bold tabular-nums text-slate-900">{formatPrice(order.totalCents)}</span><span className="inline-flex items-center gap-1 text-sm font-semibold text-sky-700"><span className="sr-only">View order details</span><ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" /></span></div>
  </Link>;
}

export function OrdersList({ orders, reviewable = [] }: { orders: OrderResponse[]; reviewable?: OrderResponse['items'] }) {
  return <div>
    <AccountPageHeader title="Your orders" description="View and track your orders." orderReference />
    {orders.length === 0 ? <section className="rounded-2xl border border-slate-200 bg-slate-50/50 px-5 py-14 text-center"><span className="mx-auto grid size-14 place-items-center rounded-full bg-sky-50 text-sky-700"><PackageIcon className="size-7" /></span><h2 className="mt-4 text-lg font-semibold text-slate-900">No orders yet</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-600">Once you place an order, you can find its details and seller updates here.</p><Link href="/shop" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-700 px-5 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Explore products</Link></section> : <section aria-labelledby="order-history-heading" className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="px-4 py-5 sm:px-6"><h2 id="order-history-heading" className="text-lg font-bold text-slate-900">Order history</h2>{reviewable.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-sky-100 bg-sky-50/60 p-4"><div className="flex items-center gap-3"><div className="flex -space-x-2">{reviewable.slice(0, 2).map(item => <OrderItemImage key={item.id} src={item.imageUrl} />)}</div><p className="text-sm font-semibold text-slate-900">{reviewable.length} {reviewable.length === 1 ? 'product' : 'products'} ready to review</p></div><Link href={`/products/${reviewable[0].productSlug}#reviews`} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Write a review</Link>{reviewable.length > 1 && <details className="w-full text-sm text-slate-700"><summary className="cursor-pointer font-semibold text-sky-700">See all products to review</summary><ul className="mt-2 space-y-2">{reviewable.map(item => <li key={item.id}><Link href={`/products/${item.productSlug}#reviews`} className="hover:underline">{item.productName}</Link></li>)}</ul></details>}</div>}</div><div role="region" aria-label="Order history table, scroll horizontally" tabIndex={0} className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-700"><div className="min-w-[760px]"><div aria-hidden="true" className="grid grid-cols-[minmax(110px,0.9fr)_minmax(300px,2fr)_minmax(115px,1fr)_auto] gap-4 px-4 pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 sm:px-6"><span>Date</span><span>Products</span><span>Status</span><span>Total</span></div>{orders.map(order => <OrderRow key={order.id} order={order} />)}</div></div></section>}
  </div>;
}
