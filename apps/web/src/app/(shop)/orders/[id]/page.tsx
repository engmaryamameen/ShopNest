import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowRightIcon } from '@/assets/icons';
import { api, ApiError } from '@/lib/api';
import { CancelOrderButton } from '@/components/shop/cancel-order-button';
import { RequestReturnButton } from '@/components/shop/request-return-button';
import { OrderItemImage } from '@/components/shop/account/order-item-image';
import { AccountPageHeader } from '@/components/shop/account/account-page-header';
import { SellerVerificationBadge } from '@/components/product/seller-verification-badge';
import { formatPrice } from '@/lib/format-price';
import type { OrderResponse } from '@/lib/api-types';

export const dynamic = 'force-dynamic';

const statusLabels: Record<string, string> = { PENDING: 'Order received', CONFIRMED: 'Confirmed', READY_FOR_PICKUP: 'Ready for pickup', SHIPPED: 'On the way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled' };
const returnLabels: Record<string, string> = { REQUESTED: 'Return requested', REJECTED: 'Return rejected', REFUNDED: 'Refunded' };
const displayStatus = (status: string) => statusLabels[status] ?? status.replaceAll('_', ' ');

function Detail({ label, value }: { label: string; value?: string | null }) {
  return <div className="min-w-0"><dt className="text-sm text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-medium text-slate-900">{value || 'Not available'}</dd></div>;
}

export default async function OrderDetailPage({ params, modal = false }: { params: Promise<{ id: string }>; modal?: boolean }) {
  const { id } = await params;
  const cookieHeader = (await cookies()).toString();
  let order: OrderResponse;
  let guestAccess = false;
  try { order = await api.getOrder(id, cookieHeader); }
  catch (error) {
    if (!(error instanceof ApiError) || (error.status !== 401 && error.status !== 404)) throw error;
    try { order = await api.getGuestOrder(id, cookieHeader); guestAccess = true; }
    catch (guestError) { if (guestError instanceof ApiError && guestError.status === 404) notFound(); throw guestError; }
  }
  const subtotal = order.pricingSnapshot?.regularSubtotalCents ?? order.totalCents + order.discountCents;
  const discount = order.discountCents + (order.pricingSnapshot?.directDiscountCents ?? 0);
  const date = new Date(order.createdAt);
  const formattedDate = Number.isNaN(date.getTime()) ? 'Not available' : new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  const paymentStatus = order.checkoutDetails?.paymentStatus;
  const payment = paymentStatus === 'PAID' ? (order.checkoutDetails?.paymentMethod === 'STRIPE' ? 'Card via Stripe · Paid' : 'Paid') : paymentStatus === 'PAY_ON_FULFILLMENT' ? 'Pay on delivery or pickup' : paymentStatus === 'PENDING' ? (order.checkoutDetails?.paymentMethod === 'STRIPE' ? 'Card via Stripe · Payment pending' : 'Payment pending') : paymentStatus === 'EXPIRED' ? 'Payment expired' : 'Payment details were not recorded';

  return <div className="mx-auto w-full max-w-6xl text-slate-900">
    {!modal && <AccountPageHeader title="Order details" description="Review your purchase and seller updates." action={<Link href={guestAccess ? '/shop' : '/orders'} className="group inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"><ArrowRightIcon aria-hidden="true" className="size-4 rotate-180 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />{guestAccess ? 'Continue shopping' : 'Back to orders'}</Link>} />}
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-10">
      <section aria-labelledby="order-products-heading" className="min-w-0">
        <h2 id="order-products-heading" className="text-lg font-bold">{order.items.length} {order.items.length === 1 ? 'product' : 'products'}</h2>
        <div className="mt-4 space-y-3">{order.items.map(item => {
          const vendorOrder = order.vendorOrders.find(group => group.id === item.vendorOrderId);
          const canReturn = !guestAccess && vendorOrder?.status === 'DELIVERED' && !item.returnRequest;
          return <article key={item.id} className="flex gap-4 rounded-2xl border border-slate-200 p-3 sm:p-4">
            <OrderItemImage src={item.imageUrl} large />
            <div className="min-w-0 flex-1"><Link href={`/products/${item.productSlug}`} className="font-semibold leading-snug text-slate-900 hover:text-sky-700 hover:underline">{item.productName}</Link><p className="mt-1 text-sm text-slate-500">{item.vendorName ? `Sold by ${item.vendorName}` : 'Seller unavailable'}</p><p className="mt-2 text-sm text-slate-600">Quantity: {item.quantity} · {formatPrice(item.unitPriceCents)} each</p><p className="mt-2 font-bold tabular-nums">{formatPrice(item.pricingSnapshot ? (item.totalCents ?? item.unitPriceCents * item.quantity) : item.unitPriceCents * item.quantity)}</p>{item.returnRequest ? <p className="mt-2 text-sm text-slate-600">{returnLabels[item.returnRequest.status] ?? item.returnRequest.status}</p> : canReturn ? <div className="mt-2"><RequestReturnButton orderItemId={item.id} /></div> : null}</div>
          </article>;
        })}</div>
      </section>
      <div className="min-w-0 space-y-7">
        <section aria-labelledby="order-info-heading"><h2 id="order-info-heading" className="text-lg font-bold">Details</h2><dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-5"><Detail label="Order ID" value={`#${order.id.slice(0, 8).toUpperCase()}`} /><Detail label="Date" value={formattedDate} /><Detail label="Total" value={formatPrice(order.totalCents)} /><Detail label="Status" value={displayStatus(order.status)} /><Detail label="Payment" value={payment} /></dl>
          <div className="mt-5 border-t border-slate-100 pt-5"><h3 className="text-sm font-semibold text-slate-900">Customer details</h3>{order.checkoutDetails?.name || order.checkoutDetails?.phone || order.checkoutDetails?.email || order.checkoutDetails?.address || order.checkoutEmail ? <dl className="mt-4 grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2"><Detail label="Name" value={order.checkoutDetails?.name} /><Detail label="Phone" value={order.checkoutDetails?.phone} /><Detail label="Email" value={order.checkoutDetails?.email ?? order.checkoutEmail} /><Detail label="Delivery address" value={order.checkoutDetails?.address} /></dl> : <p className="mt-2 text-sm text-slate-500">Customer details were not saved for this order.</p>}</div>
        </section>
        {order.vendorOrders.length > 0 && <section className="border-t border-slate-100 pt-6"><h2 className="text-lg font-bold">Seller information</h2><ul className="mt-4 space-y-3">{order.vendorOrders.map(group => <li key={group.id} className="rounded-xl border border-slate-200 p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-1.5"><span className="font-semibold text-slate-900">{group.vendor.name}</span>{group.vendor.verified && <SellerVerificationBadge />}</div><span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800">{displayStatus(group.status)}</span></div><dl className="mt-4 grid grid-cols-1 gap-x-5 gap-y-3 border-t border-slate-100 pt-4 sm:grid-cols-2"><Detail label="Fulfillment method" value={group.fulfillmentSnapshot?.method === 'PICKUP' ? 'Pickup' : group.fulfillmentSnapshot?.method === 'DELIVERY' ? 'Delivery' : null} />{group.fulfillmentSnapshot?.method === 'PICKUP' && <><Detail label="Pickup location" value={group.fulfillmentSnapshot.name} /><Detail label="Pickup address" value={group.fulfillmentSnapshot.address} /><Detail label="Pickup time" value={group.fulfillmentSnapshot.pickupTime} />{group.fulfillmentSnapshot.openingHours && <Detail label="Opening hours" value={group.fulfillmentSnapshot.openingHours} />}</>}{group.fulfillmentSnapshot?.method === 'DELIVERY' && group.fulfillmentSnapshot.postalCode && <Detail label="Delivery postal code" value={group.fulfillmentSnapshot.postalCode} />}</dl></li>)}</ul></section>}
        <section className="border-t border-slate-100 pt-6"><h2 className="text-lg font-bold">Bill</h2><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-4"><dt className="text-slate-600">Subtotal</dt><dd className="font-medium tabular-nums">{formatPrice(subtotal)}</dd></div>{discount > 0 && <div className="flex justify-between gap-4 text-emerald-700"><dt>Discount</dt><dd className="tabular-nums">−{formatPrice(discount)}</dd></div>}{order.pricingSnapshot && <><div className="flex justify-between gap-4"><dt className="text-slate-600">Tax added</dt><dd>{formatPrice(order.pricingSnapshot.addedTaxCents ?? 0)}</dd></div>{!!order.pricingSnapshot.includedTaxCents && <div className="flex justify-between gap-4"><dt className="text-slate-600">Tax already included</dt><dd>{formatPrice(order.pricingSnapshot.includedTaxCents)}</dd></div>}{order.shippingCents != null && <div className="flex justify-between gap-4"><dt className="text-slate-600">Shipping</dt><dd>{formatPrice(order.shippingCents)}</dd></div>}</>}<div className="flex justify-between gap-4 border-t border-slate-200 pt-4 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.totalCents)}</dd></div></dl></section>
        {order.statusHistory.length > 0 && <details className="border-t border-slate-100 pt-5 text-sm"><summary className="cursor-pointer font-semibold">Status history</summary><ul className="mt-3 space-y-2 text-slate-600">{order.statusHistory.map(history => <li key={history.id} className="flex flex-wrap justify-between gap-2"><span>{displayStatus(history.fromStatus)} → {displayStatus(history.toStatus)}</span><time dateTime={history.createdAt}>{new Date(history.createdAt).toLocaleString()}</time></li>)}</ul></details>}
        {!guestAccess && order.status === 'PENDING' && <CancelOrderButton orderId={order.id} />}
      </div>
    </div>
  </div>;
}
