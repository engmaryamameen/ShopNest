import { DeliveryPinIcon } from '@/assets/icons';
import type { DeliveryLocation } from './delivery-location';
import { FOCUS_RING } from './styles';

export function LocationDisplay({
  location,
  onOpen,
  variant = 'header',
}: {
  location: DeliveryLocation | null;
  onOpen: () => void;
  variant?: 'header' | 'utility';
}) {
  const label = location?.label ?? 'Choose your location';
  const utility = variant === 'utility';
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={
        location ? `Delivery location: ${label}. Change location` : 'Choose your location'
      }
      title={location?.details || 'Choose a delivery address'}
      className={`${utility ? 'inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap text-right text-xs font-normal leading-4 text-slate-600' : `inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border border-slate-200/80 px-1.5 text-slate-700 xl:h-[46px] xl:justify-start xl:gap-[7px] xl:border-transparent xl:px-1 ${location ? '' : 'w-10 xl:w-auto'}`} transition-colors hover:text-[var(--shopnest-action)] ${FOCUS_RING}`}
    >
      <DeliveryPinIcon
        className={`${utility ? 'size-[18px]' : 'size-4 xl:size-5'} shrink-0 text-[var(--shopnest-action)]`}
      />
      {utility && !location ? (
        <span>{label}</span>
      ) : utility ? (
        <span className="inline-flex max-w-40 min-w-0">
          <span className="shrink-0">Deliver to&nbsp;</span>
          <bdi className="min-w-0 truncate font-bold text-slate-700">{label}</bdi>
        </span>
      ) : (
        <span className={`${location ? '' : 'hidden xl:block'} min-w-0 text-left`}>
          <span className="hidden text-[9px] font-normal leading-[14px] text-black/40 xl:block">
            {location ? 'Deliver to' : 'Delivery'}
          </span>
          <bdi
            className={`block max-w-10 truncate text-[11px] min-[360px]:max-w-14 xl:max-w-[120px] xl:text-xs xl:leading-[18px] ${location ? 'font-bold text-slate-700' : 'font-normal'}`}
          >
            {label}
          </bdi>
        </span>
      )}
    </button>
  );
}
