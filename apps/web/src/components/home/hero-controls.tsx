import { ArrowRightIcon } from '@/assets/icons';
import type { HeroSlide } from './hero-slides';

const arrowClass =
  'absolute top-1/2 z-20 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-slate-700 opacity-0 shadow-[0_3px_14px_rgb(15_23_42/15%)] transition-[background-color,opacity] duration-200 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] lg:grid lg:group-hover/hero:opacity-100 lg:group-focus-within/hero:opacity-100 [@media(hover:none)]:opacity-100 motion-reduce:transition-none';

export function HeroControls({
  slides,
  activeIndex,
  paused,
  reducedMotion,
  onSelect,
  onToggle,
}: {
  slides: HeroSlide[];
  activeIndex: number;
  paused: boolean;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
  onToggle: () => void;
}) {
  if (slides.length < 2) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Previous slide"
        onClick={() => onSelect(activeIndex - 1)}
        className={`${arrowClass} left-6 xl:left-10`}
      >
        <ArrowRightIcon className="size-[18px] rotate-180" />
      </button>
      <div
        className="absolute inset-x-0 bottom-0 z-20 flex justify-center lg:hidden"
        aria-label="Choose a campaign"
      >
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            aria-label={`Show slide ${index + 1}: ${slide.title}`}
            aria-current={index === activeIndex ? 'true' : undefined}
            onClick={() => onSelect(index)}
            className="group/dot flex h-7 w-6 items-end justify-center rounded-full pb-1 focus-visible:outline-2 focus-visible:outline-[var(--shopnest-action)]"
          >
            <span
              className={`h-1.5 rounded-full shadow-[0_1px_3px_rgb(0_0_0/40%)] transition-[width,background-color] duration-300 motion-reduce:transition-none ${index === activeIndex ? 'w-4 bg-[var(--shopnest-action)]' : 'w-1.5 bg-white/80 group-hover/dot:bg-white'}`}
            />
          </button>
        ))}
      </div>
      {!reducedMotion && (
        <button
          type="button"
          onClick={onToggle}
          className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-4 focus:z-30 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:text-slate-700 focus:outline-2 focus:outline-offset-2 focus:outline-[var(--shopnest-action)]"
        >
          {paused ? 'Play slideshow' : 'Pause slideshow'}
        </button>
      )}
      <button
        type="button"
        aria-label="Next slide"
        onClick={() => onSelect(activeIndex + 1)}
        className={`${arrowClass} right-6 xl:right-10`}
      >
        <ArrowRightIcon className="size-[18px]" />
      </button>
    </>
  );
}
