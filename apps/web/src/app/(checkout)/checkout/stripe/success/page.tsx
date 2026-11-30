import Link from 'next/link';
import { api } from '@/lib/api';
import styles from './success.module.css';

export const dynamic = 'force-dynamic';

export default async function StripeCheckoutSuccessPage({ searchParams }: { searchParams: Promise<{ order_id?: string; session_id?: string }> }) {
  const { order_id: orderId, session_id: sessionId } = await searchParams;
  const confirmation = orderId && sessionId
    ? await api.confirmStripePayment(sessionId, orderId).catch(() => null)
    : null;
  const paid = confirmation?.status === 'PAID';
  const cancelled = confirmation?.status === 'CANCELLED';
  return <main className="grid min-h-[calc(100dvh-5rem)] place-items-center px-5 py-12 text-center text-slate-900">
    <section className="w-full max-w-xl px-6 py-10 sm:px-10">
      <span className={`${styles.successMark} relative mx-auto grid size-24 place-items-center rounded-full ${paid ? 'bg-emerald-50/80 text-emerald-600' : 'bg-sky-50 text-[var(--shopnest-action)]'}`}>
        {paid ? <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className="size-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <circle className={styles.successCircle} cx="32" cy="32" r="27" />
          <path className={styles.successCheck} d="m19 33 9 9 18-20" />
        </svg> : <span aria-hidden="true" className="size-8 animate-spin rounded-full border-[3px] border-current/20 border-t-current motion-reduce:animate-none" />}
      </span>
      <p className={`mt-8 text-xs font-bold uppercase tracking-[0.18em] ${paid ? 'text-emerald-700' : 'text-[var(--shopnest-action)]'}`}>{paid ? 'Order confirmed' : cancelled ? 'Order cancelled' : 'Payment confirmation'}</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{paid ? 'Payment received' : cancelled ? 'This order was cancelled' : 'We’re confirming your payment'}</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-7 text-slate-600">{paid
        ? 'Your payment is confirmed. The seller has received your order and will begin preparing it.'
        : cancelled
          ? 'This order was cancelled before payment could be applied. Please return to your cart to place a new order.'
          : 'This usually takes just a moment. We’re checking your payment with Stripe, and your order will be ready as soon as it’s confirmed.'}</p>
      {orderId ? <Link href={`/orders/${orderId}`} className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--shopnest-action)] px-8 text-sm font-bold text-white shadow-sm transition-[background-color,transform,box-shadow] hover:-translate-y-0.5 hover:bg-sky-700 hover:shadow-md">View your order</Link> : <Link href="/orders" className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-[var(--shopnest-action)] px-8 text-sm font-bold text-white shadow-sm transition-[background-color,transform,box-shadow] hover:-translate-y-0.5 hover:bg-sky-700 hover:shadow-md">View your orders</Link>}
    </section>
  </main>;
}
