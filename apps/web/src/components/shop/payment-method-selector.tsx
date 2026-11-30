'use client';

import type { CheckoutPaymentMethod } from '@/lib/api-types';
import { CashIcon, CreditCardIcon } from './checkout-icons';

interface PaymentMethodSelectorProps {
  value: CheckoutPaymentMethod;
  onChange: (value: CheckoutPaymentMethod) => void;
}

export function PaymentMethodSelector({ value, onChange }: PaymentMethodSelectorProps) {
  return <section aria-labelledby="checkout-payment-title" className="rounded-2xl bg-slate-50/80 p-5 sm:p-6">
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-[var(--shopnest-action)] ring-1 ring-slate-200">3</span>
      <div>
        <h2 id="checkout-payment-title" className="text-lg font-bold tracking-tight">Select payment method</h2>
        <p className="mt-1 text-sm leading-5 text-slate-600">Choose how you would like to pay for this order.</p>
      </div>
    </div>

    <div role="radiogroup" aria-labelledby="checkout-payment-title" className="mt-5 space-y-3">
      <button
        type="button"
        role="radio"
        aria-checked={value === 'STRIPE'}
        onClick={() => onChange('STRIPE')}
        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left outline-none transition-[border-color,background-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 ${value === 'STRIPE' ? 'border-[var(--shopnest-action)] bg-sky-50/70 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
      >
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${value === 'STRIPE' ? 'bg-sky-100 text-[var(--shopnest-action)]' : 'bg-slate-100 text-slate-500'}`}><CreditCardIcon /></span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">Credit or debit card</span>
            <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">Stripe</span>
          </span>
          <span className="mt-1 block text-sm leading-5 text-slate-600">Pay now securely on Stripe’s hosted checkout.</span>
        </span>
        <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full border ${value === 'STRIPE' ? 'border-[var(--shopnest-action)]' : 'border-slate-300'}`}>{value === 'STRIPE' && <span className="size-3 rounded-full bg-[var(--shopnest-action)]" />}</span>
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={value === 'CASH'}
        onClick={() => onChange('CASH')}
        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left outline-none transition-[border-color,background-color,box-shadow,transform] duration-200 focus-visible:ring-2 focus-visible:ring-[var(--shopnest-action)] focus-visible:ring-offset-2 ${value === 'CASH' ? 'border-[var(--shopnest-action)] bg-sky-50/70 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'}`}
      >
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${value === 'CASH' ? 'bg-sky-100 text-[var(--shopnest-action)]' : 'bg-slate-100 text-slate-500'}`}><CashIcon /></span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-900">Cash</span>
            <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">No fee</span>
          </span>
          <span className="mt-1 block text-sm leading-5 text-slate-600">Pay when your order is delivered or collected.</span>
        </span>
        <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full border ${value === 'CASH' ? 'border-[var(--shopnest-action)]' : 'border-slate-300'}`}>
          {value === 'CASH' && <span className="size-3 rounded-full bg-[var(--shopnest-action)]" />}
        </span>
      </button>
    </div>
  </section>;
}
