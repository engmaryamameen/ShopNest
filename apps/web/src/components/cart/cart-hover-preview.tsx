'use client';

import Image from 'next/image';
import { ListSkeleton } from '@/components/ui/skeleton';
import { ChevronRightIcon } from '@/assets/icons';
import { formatPrice } from '@/lib/format-price';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import { useCart } from '@/lib/use-cart';
import { CartAvailabilitySignals } from './cart-availability-signals';

export function CartHoverPreview({ onOpen }: { signedIn: boolean; onOpen: () => void }) {
  const cart = useCart();
  const items = cart.data?.items ?? [];
  return <section aria-label="Cart preview" className="w-[min(390px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-[0_12px_36px_rgba(15,23,42,.16)]">
    {cart.isPending ? <ListSkeleton label="Loading cart" count={2} /> : cart.isError ? <p className="py-3 text-sm text-slate-600">Your cart is temporarily unavailable.</p> : !items.length ? <p className="py-3 text-sm text-slate-600">Your cart is empty.</p> : <><ul className="space-y-3">{items.slice(0, 3).map((item) => <li key={item.id} className="flex items-start gap-3"><span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-slate-50">{item.product.imageUrl && <Image src={item.product.imageUrl} alt="" fill sizes="48px" className="object-contain" unoptimized={!isFirstPartyImageUrl(item.product.imageUrl)} />}</span><span className="min-w-0 flex-1 text-sm font-semibold"><span className="block truncate">{item.product.name} <span className="font-normal text-slate-500">×{item.quantity}</span></span><CartAvailabilitySignals item={item} compact /></span><span className="shrink-0 text-sm font-bold text-[var(--shopnest-action)]">{formatPrice(item.lineTotalCents ?? item.priceCents * item.quantity)}</span></li>)}</ul>{items.length > 3 && <p className="mt-3 text-xs text-slate-500">+{items.length - 3} more {items.length - 3 === 1 ? 'item' : 'items'}</p>}</>}
    <button type="button" onClick={onOpen} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--shopnest-action)] px-4 text-sm font-bold text-white hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)]">{items.length ? <>Review cart {cart.data?.pricing?.totalCents !== undefined && <span>· {formatPrice(cart.data.pricing.totalCents)}</span>}</> : 'Open cart'}<ChevronRightIcon className="size-5 shrink-0" /></button>
  </section>;
}
