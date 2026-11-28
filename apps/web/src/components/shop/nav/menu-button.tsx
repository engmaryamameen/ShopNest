import { MenuIcon } from '@/assets/icons';
import { FOCUS_RING } from './styles';

/** Both header placements control the same drawer; only one is visible at a time. */
export function MenuButton({
  onOpen,
  expanded,
  controls,
  className = '',
}: {
  onOpen: () => void;
  expanded: boolean;
  controls: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open menu"
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-controls={controls}
      className={`size-11 shrink-0 place-items-center rounded-xl border border-slate-200/80 bg-white text-slate-700 transition-colors hover:bg-sky-50 hover:text-[var(--shopnest-action)] motion-reduce:transition-none ${FOCUS_RING} ${className}`}
    >
      <MenuIcon className="size-[18px]" />
    </button>
  );
}
