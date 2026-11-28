import { NotificationIcon } from '@/components/ui/notification-icon';
import { formatPrice } from '@/lib/format-price';
import type { PriceQuote } from '@/lib/api-types';

/** Only show an offer confirmed for this exact line by the cart pricing engine. */
export function CartFeedbackOffer({ line }: { line?: NonNullable<PriceQuote['lines']>[number] }) {
  if (!line) return null;
  const savings = line.directDiscountCents + line.automaticDiscountCents + line.couponDiscountCents;
  if (savings <= 0) return null;
  const regularTotal = line.regularUnitPriceCents * line.quantity;
  const percent = regularTotal > 0 ? Math.round((savings / regularTotal) * 100) : 0;
  return (
    <section
      aria-label="Special offer"
      className="mt-3 overflow-hidden rounded-xl border border-sky-100 bg-sky-50/60"
    >
      <div className="flex items-center gap-2 bg-[var(--shopnest-action)] px-3 py-2 text-xs font-medium text-white [&>svg]:size-4 [&>svg]:text-white">
        <NotificationIcon type="info" />
        This product is included in a special offer
      </div>
      <div className="px-3 py-2.5">
        <p className="text-sm font-semibold text-slate-900">
          {percent > 0 ? `${percent}% off` : `${formatPrice(savings)} off`} this product
        </p>
        <p className="mt-0.5 text-xs text-slate-600">
          You save {formatPrice(savings)} on{' '}
          {line.quantity === 1 ? 'this item' : `these ${line.quantity} items`}. Applied to your
          cart.
        </p>
      </div>
    </section>
  );
}
