import { AccountPageHeader } from '@/components/shop/account/account-page-header';
import Image from 'next/image';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { formatPrice } from '@/lib/format-price';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { ArrowRightIcon, ChevronRightIcon, HeartIcon, OrderBasketIcon, PackageIcon, TrackOrderIcon, UserIcon } from '@/assets/icons';
import { ProductVerifiedIcon, VerifiedBadgeIcon } from '@/components/ui/icons/product-icons';
import type { AddressResponse, OrderResponse, OrderStatus, ProductDetailResponse, WishlistItemResponse } from '@/lib/api-types';
import styles from './account-overview.module.css';

export const dynamic = 'force-dynamic';

const activeStatuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'READY_FOR_PICKUP', 'SHIPPED'];

function humanName(fullName: string | null, email: string) {
  const saved = fullName?.trim();
  if (saved && !/^(shopnest customer|shopnest|customer)$/i.test(saved)) return saved.split(/\s+/)[0];
  const localPart = email.split('@')[0] ?? '';
  const words = localPart.replace(/[._-]+/g, ' ').replace(/\d+/g, '').trim().split(/\s+/)
    .filter((word) => word && !/^(shopnest|customer|user|admin|eng)$/i.test(word));
  return words[0] ? `${words[0][0].toLocaleUpperCase()}${words[0].slice(1).toLocaleLowerCase()}` : null;
}

function addressSummary(address: AddressResponse) {
  return [address.line1, address.line2, address.city, address.state, address.postalCode, address.country]
    .filter(Boolean).join(', ');
}

export default async function AccountOverviewPage() {
  const cookieHeader = (await cookies()).toString();
  let me;
  let orders: OrderResponse[];
  let addresses: AddressResponse[];
  let wishlist: WishlistItemResponse[];
  try {
    [me, orders, addresses, wishlist] = await Promise.all([
      api.me(cookieHeader), api.listOrders(cookieHeader), api.listAddresses(cookieHeader), api.listWishlist(cookieHeader),
    ]);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login?returnTo=/account');
    throw error;
  }

  const sorted = [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const active = sorted.filter((candidate) => activeStatuses.includes(candidate.status));
  const order = active[0] ?? sorted[0];
  const displayName = humanName(me.user.fullName, me.user.email);
  const activeShipments = orders.reduce((count, candidate) => count + candidate.vendorOrders.filter((vendorOrder) =>
    ['CONFIRMED', 'READY_FOR_PICKUP', 'SHIPPED'].includes(vendorOrder.status)).length, 0);
  const defaultAddress = addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;

  const orderProducts = order?.items ?? [];
  const productDetails = await Promise.all(orderProducts.map(async (item) => {
    try { return [item.productSlug, await api.getProduct(item.productSlug, cookieHeader)] as const; }
    catch { return [item.productSlug, null] as const; }
  }));
  const imageBySlug = new Map<string, ProductDetailResponse | null>(productDetails);
  const savedBrands = [...new Map(wishlist.filter((item) => item.brand?.name).map((item) => [item.brand!.id, item.brand!])).values()].slice(0, 4);

  return <div className="space-y-8 sm:space-y-9">
    <section aria-labelledby="account-welcome-heading" className="relative">
      <AccountPageHeader id="account-welcome-heading" title={displayName ? `Welcome back, ${displayName}` : 'Welcome back'} description="View your ShopNest account activity." action={<Link href="/shop" className="group inline-flex h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-sky-800 transition-colors hover:text-sky-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2">Continue shopping <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" /></Link>} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Account activity">
        <AccountStat label="Total orders" value={orders.length} detail="Orders placed" icon={<OrderBasketIcon className="size-5" />} />
        <AccountStat label="Active shipments" value={activeShipments} detail="Being prepared or shipped" icon={<TrackOrderIcon className="size-[18px]" />} />
        <AccountStat label="Wishlist items" value={wishlist.length} detail="Saved for later" icon={<HeartIcon className="size-5" />} />
      </div>
    </section>

    <section aria-labelledby="order-updates-heading">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h2 id="order-updates-heading" className="text-xl font-semibold tracking-tight text-slate-950">{order && activeStatuses.includes(order.status) ? 'In progress Orders' : 'Your latest order'}</h2></div>
        <Link href="/orders" className="group inline-flex items-center gap-1 text-sm font-semibold text-sky-800 transition-colors hover:text-sky-950">All orders <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" /></Link>
      </div>

      {order ? <OrderSummaryCard order={order} imageBySlug={imageBySlug} /> : <div className="rounded-2xl bg-slate-50 px-5 py-7 sm:px-7">
        <h3 className="text-base font-semibold text-slate-900">Your orders will appear here</h3>
        <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">Once you place an order, you can follow payment and each seller’s delivery or pickup updates from this page.</p>
        <Link href="/shop" className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-800">Explore products</Link>
      </div>}
    </section>

    <div className="grid gap-8 border-t border-slate-100 pt-7 lg:grid-cols-2 lg:gap-10">
      <section aria-labelledby="account-security-heading" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="account-security-heading" className="text-base font-semibold leading-6 text-slate-950">Account details</h2>
          <Link href="/account/profile" className="group/link inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sky-800 hover:text-sky-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Edit profile <ChevronRightIcon className="size-4 transition-transform duration-150 group-hover/link:translate-x-0.5 motion-reduce:transition-none" /></Link>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div aria-hidden="true" className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-50 text-sm font-semibold text-sky-800 ring-1 ring-sky-100">{me.user.avatarUrl ? <Image src={me.user.avatarUrl} alt="" fill sizes="48px" unoptimized className="object-cover" /> : (displayName?.slice(0, 1) ?? <UserIcon className="size-6 text-sky-700" />)}</div>
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="break-words text-sm font-semibold text-slate-900">{me.user.fullName?.trim() || displayName || me.user.email}</p>{me.user.emailVerifiedAt ? <span title="Verified email address" className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"><VerifiedBadgeIcon className="size-3.5" /> Verified</span> : <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">Not verified</span>}</div><p className="mt-1 break-all text-sm leading-5 text-slate-600">{me.user.email}</p></div>
        </div>
        <div className="mt-5 border-t border-slate-100 pt-4"><p className="text-sm font-semibold text-slate-800">Default shipping address</p><p className="mt-1 break-words text-sm leading-5 text-slate-600">{defaultAddress ? addressSummary(defaultAddress) : 'No default address added yet.'}</p><Link href="/account/addresses" className="group/link mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sky-800 hover:text-sky-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">{defaultAddress ? 'Manage addresses' : 'Add an address'} <ChevronRightIcon className="size-4 transition-transform duration-150 group-hover/link:translate-x-0.5 motion-reduce:transition-none" /></Link></div>
      </section>
      <section aria-labelledby="marketplace-heading" className="min-w-0 border-t border-slate-100 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="marketplace-heading" className="text-base font-semibold leading-6 text-slate-950">Saved for later</h2><Link href="/account/wishlist" className="group/link inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sky-800 hover:text-sky-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">View wishlist <ChevronRightIcon className="size-4 transition-transform duration-150 group-hover/link:translate-x-0.5 motion-reduce:transition-none" /></Link></div>
        {wishlist.length ? <div className="mt-3 flex flex-wrap items-center gap-2" aria-label={`${wishlist.length} saved wishlist items`}>{wishlist.slice(0, 5).map(item => <Link key={item.id} href={`/products/${item.slug}`} title={item.name} aria-label={item.name} className="flex size-14 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white transition-colors duration-150 hover:border-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">{item.imageUrl ? <Image src={item.imageUrl} alt="" width={56} height={56} className="h-full w-full object-contain p-1" unoptimized={!isFirstPartyImageUrl(item.imageUrl)} /> : <HeartIcon className="size-5 text-slate-400" />}</Link>)}{wishlist.length > 5 && <Link href="/account/wishlist" className="flex size-14 items-center justify-center rounded-lg bg-slate-50 text-xs font-semibold text-sky-800">+{wishlist.length - 5}</Link>}<span className="ml-1 text-sm text-slate-600">{wishlist.length} saved {wishlist.length === 1 ? 'item' : 'items'}</span></div> : <p className="mt-3 text-sm leading-5 text-slate-600">Save products to find them here later.</p>}
        {savedBrands.length > 0 && <div className="mt-5"><p className="text-sm font-semibold text-slate-800">Saved brands</p><div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">{savedBrands.map(brand => <Link key={brand.id} href={`/shop?brand=${encodeURIComponent(brand.slug)}&inStock=true`} className="text-sm text-sky-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">{brand.name}</Link>)}</div></div>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 border-t border-slate-100 pt-4"><div><p className="text-sm font-semibold text-slate-800">{me.user.role === 'VENDOR' ? 'Your ShopNest store' : 'Sell on ShopNest'}</p><p className="mt-1 text-sm text-slate-600">{me.user.role === 'VENDOR' ? 'Manage your store and products.' : 'Reach shoppers with your own store.'}</p></div><Link href="/vendor" className="group/link inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-sky-800 hover:text-sky-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">{me.user.role === 'VENDOR' ? 'Seller workspace' : 'Learn more'} <ArrowRightIcon className="size-4 transition-transform duration-150 group-hover/link:translate-x-0.5 motion-reduce:transition-none" /></Link></div>
      </section>
    </div>
  </div>;
}

function AccountStat({ label, value, detail, icon }: { label: string; value: number; detail: string; icon: React.ReactNode }) {
  const accent = label === 'Total orders'
    ? { icon: 'bg-emerald-50 text-emerald-700 ring-emerald-100', value: 'text-emerald-800' }
    : label === 'Active shipments'
      ? { icon: 'bg-sky-50 text-sky-700 ring-sky-100', value: 'text-sky-800' }
      : { icon: 'bg-rose-50 text-rose-600 ring-rose-100', value: 'text-rose-700' };

  return <div className="group min-w-0 rounded-2xl bg-white p-4 shadow-[0_6px_22px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/80 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.1)] motion-reduce:transition-none sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <span aria-hidden="true" className={`flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ${accent.icon}`}>{icon}</span>
      <span className={`text-3xl font-semibold leading-none tabular-nums tracking-tight ${accent.value}`}>{value}</span>
    </div>
    <span className="mt-4 block truncate text-sm font-semibold text-slate-900 sm:text-[15px]">{label}</span>
    <span className="mt-1 block truncate text-xs text-slate-500">{detail}</span>
  </div>;
}

function OrderSummaryCard({ order, imageBySlug }: { order: OrderResponse; imageBySlug: Map<string, ProductDetailResponse | null> }) {
  const isCancelled = order.status === 'CANCELLED';
  const sellers = [...new Set(order.vendorOrders.map((vendorOrder) => vendorOrder.vendor.name).filter(Boolean))];
  const itemSellers = [...new Set(order.items.map((item) => item.vendorName).filter((name): name is string => Boolean(name)))];
  const sellerNames = sellers.length ? sellers : itemSellers;
  const paymentStatus = order.checkoutDetails?.paymentStatus;
  const paymentLabel = paymentStatus === 'PAID' ? 'Paid' : paymentStatus === 'PAY_ON_FULFILLMENT' ? 'Pay on delivery or pickup' : 'Payment pending';
  const statusLabel = isCancelled ? 'Cancelled' : order.status === 'DELIVERED' ? 'Delivered' : order.status === 'SHIPPED' ? 'Shipped' : order.status === 'READY_FOR_PICKUP' ? 'Ready for pickup' : order.status === 'CONFIRMED' ? 'Processing' : order.status === 'PENDING' ? 'Order received' : 'In progress';
  const paymentBadgeClass = paymentStatus === 'PAID'
    ? 'bg-emerald-50 text-emerald-800'
    : paymentStatus === 'PAY_ON_FULFILLMENT'
      ? 'bg-slate-100 text-slate-700'
      : 'bg-amber-50 text-amber-800';
  return <Link href={`/orders/${order.id}`} className="group block rounded-2xl bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.07)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(15,23,42,0.11)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 motion-reduce:transition-none sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-b border-slate-100 pb-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="text-base font-semibold text-slate-950">Order #{order.id.slice(0, 8).toUpperCase()}</h3>
        <span className="text-sm text-slate-500">{new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
        {sellerNames.length === 1 ? <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-sky-50 px-2.5 text-xs font-semibold text-sky-900"><span>Sold by: {sellerNames[0]}</span>{sellerNames[0] === 'ShopNest Direct' && <ProductVerifiedIcon className="size-4" />}</span> : sellerNames.length > 1 ? <span className="inline-flex min-h-7 items-center rounded-full bg-sky-50 px-2.5 text-xs font-semibold text-sky-900">{sellerNames.length} sellers</span> : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-xs font-semibold ${isCancelled ? 'bg-slate-100 text-slate-700' : 'bg-sky-50 text-sky-800'}`}>{statusLabel}</span>
        <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-xs font-semibold ${paymentBadgeClass}`}>{paymentLabel}</span>
      </div>
    </div>

    <div className={`${styles.orderItemsScroll} mt-3 w-full min-w-0`}>
      <table className="w-full min-w-0 table-fixed text-left">
        <thead>
          <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
            <th scope="col" className="w-[64%] pb-2 pr-2 md:w-[40%] md:pr-3 xl:w-[35%]">Product</th>
            <th scope="col" className="hidden pb-2 px-2 md:table-cell md:w-[18%] xl:px-3">Seller</th>
            <th scope="col" className="hidden pb-2 px-2 xl:table-cell xl:w-[15%] xl:px-3">Fulfillment</th>
            <th scope="col" className="w-[14%] pb-2 px-1 text-center md:w-[8%] md:px-2">Qty</th>
            <th scope="col" className="hidden pb-2 px-2 text-right md:table-cell md:w-[14%] xl:w-[12%] xl:px-3">Each</th>
            <th scope="col" className="w-[22%] pb-2 pl-1 text-right md:w-[20%] md:pl-2 xl:w-[12%] xl:pl-3">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {order.items.map((item) => {
        const product = imageBySlug.get(item.productSlug);
        const imageUrl = product?.images?.[0]?.url ?? product?.imageUrl;
        const lineTotalCents = item.totalCents ?? item.unitPriceCents * item.quantity;
        const fulfillment = order.vendorOrders.find((vendorOrder) => vendorOrder.id === item.vendorOrderId)?.fulfillmentSnapshot?.method;
        return <tr key={item.id} className="align-middle">
          <th scope="row" className="py-3 pr-2 font-normal sm:pr-3">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-slate-200/80 sm:size-11">
                {imageUrl ? <Image src={imageUrl} alt="" width={44} height={44} className="h-full w-full bg-white object-contain p-1" unoptimized={!isFirstPartyImageUrl(imageUrl)} /> : <ProductIcon />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-800">{item.productName}</span>
                <span className="mt-0.5 block text-xs text-slate-500 md:hidden">{item.vendorName || 'ShopNest seller'} · {fulfillment === 'PICKUP' ? 'Store pickup' : fulfillment === 'DELIVERY' ? 'Delivery' : 'Fulfillment pending'}</span>
                <span className="mt-0.5 block text-xs text-slate-500 md:hidden">{formatPrice(item.unitPriceCents)} each</span>
              </span>
            </div>
          </th>
          <td className="hidden py-3 px-2 text-sm text-slate-600 md:table-cell">
            {item.vendorName ? <span className="inline-flex max-w-full items-center gap-1.5"><span className="truncate">{item.vendorName}</span>{item.vendorName === 'ShopNest Direct' && <ProductVerifiedIcon className="size-3.5 shrink-0" />}</span> : <span className="text-slate-400">—</span>}
          </td>
          <td className="hidden py-3 px-3 text-sm text-slate-600 xl:table-cell">{fulfillment === 'PICKUP' ? 'Store pickup' : fulfillment === 'DELIVERY' ? 'Delivery' : <span className="text-slate-400">To be confirmed</span>}</td>
          <td className="py-3 px-1 text-center text-sm tabular-nums text-slate-600 md:px-2">{item.quantity}</td>
          <td className="hidden py-3 px-2 text-right text-sm tabular-nums text-slate-600 md:table-cell xl:px-3">{formatPrice(item.unitPriceCents)}</td>
          <td className="py-3 pl-1 text-right text-sm font-semibold tabular-nums text-slate-800 md:pl-2 xl:pl-3">{formatPrice(lineTotalCents)}</td>
        </tr>;
          })}
        </tbody>
      </table>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-3">
      <div className="flex items-center gap-4">
        <span className="text-xs font-medium text-slate-500">Order total</span>
        <span className="text-base font-semibold tabular-nums text-slate-950">{formatPrice(order.totalCents)}</span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-sky-800 transition-colors group-hover:text-sky-950">View details <ChevronRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" /></span>
      </div>
    </div>
  </Link>;
}

function ProductIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/></svg>;
}
