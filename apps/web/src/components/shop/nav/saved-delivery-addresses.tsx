import Link from 'next/link';
import { ListSkeleton } from '@/components/ui/skeleton';
import { CheckIcon } from '@/assets/icons';
import type { AddressResponse } from '@/lib/api-types';
import { addressToDeliveryLocation, type DeliveryLocation } from './delivery-location';
import { FOCUS_RING } from './styles';

export function SavedDeliveryAddresses({
  addresses,
  selectedId,
  loading,
  failed,
  onRetry,
  onChoose,
  onManage,
}: {
  addresses: AddressResponse[];
  selectedId?: string;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onChoose: (location: DeliveryLocation) => void;
  onManage: () => void;
}) {
  return (
    <section aria-labelledby="saved-delivery-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 id="saved-delivery-heading" className="text-sm font-semibold text-slate-900">
          Your saved addresses
        </h3>
        <Link
          href="/account/addresses"
          onClick={onManage}
          className={`rounded-sm text-xs text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
        >
          Manage addresses
        </Link>
      </div>
      {loading ? (
        <ListSkeleton label="Loading saved addresses" count={2} />
      ) : failed ? (
        <p className="text-sm text-slate-500">
          We couldn’t load your addresses.{' '}
          <button
            type="button"
            onClick={onRetry}
            className={`rounded-sm text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
          >
            Try again
          </button>
        </p>
      ) : addresses.length ? (
        <div className="space-y-2">
          {addresses.map((address) => {
            const destination = addressToDeliveryLocation(address);
            const selected = address.id === selectedId;
            return (
              <button
                key={address.id}
                type="button"
                aria-label={`Deliver to ${destination.label}`}
                aria-pressed={selected}
                onClick={() => onChoose(destination)}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors hover:border-sky-300 ${selected ? 'border-[var(--shopnest-action)] bg-sky-50/50' : 'border-slate-200 bg-white'} ${FOCUS_RING}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">
                    {destination.label}
                    {address.isDefault && (
                      <span className="ml-2 text-xs font-normal text-slate-500">Default</span>
                    )}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                    {destination.details}
                  </span>
                </span>
                {selected && (
                  <span
                    aria-hidden="true"
                    className="grid size-4 shrink-0 place-items-center rounded-full bg-[var(--shopnest-action)] text-white"
                  >
                    <CheckIcon className="size-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          Add a Home or Office address in your address book to use it here.
        </p>
      )}
    </section>
  );
}
