'use client';

import { useEffect, useRef, useState } from 'react';

export type ProductSection = { id: string; label: string };

export function ProductSectionNav({ sections, scrollContainerId }: { sections: ProductSection[]; scrollContainerId?: string }) {
  const [active, setActive] = useState(sections[0]?.id);
  const scrollLock = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateActiveRef = useRef<() => void>(() => {});
  const sectionIds = sections.map(section => section.id).join('|');

  useEffect(() => {
    const targets = sectionIds.split('|').map(id => document.getElementById(id)).filter((element): element is HTMLElement => !!element);
    if (!targets.length) return;
    const root = scrollContainerId ? document.getElementById(scrollContainerId) : null;
    const updateActive = () => {
      if (scrollLock.current) return;
      let current = targets[0].id;
      for (const target of targets) {
        if (target.getBoundingClientRect().top <= (root ? root.getBoundingClientRect().top + 90 : 250)) current = target.id;
      }
      setActive(current);
    };
    updateActiveRef.current = updateActive;
    updateActive();
    const scrollTarget = root ?? window;
    scrollTarget.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);
    return () => { scrollTarget.removeEventListener('scroll', updateActive); window.removeEventListener('resize', updateActive); if (scrollLock.current) clearTimeout(scrollLock.current); };
  }, [sectionIds, scrollContainerId]);

  return <nav aria-label="Product sections" className={`${scrollContainerId ? 'w-full bg-white' : 'sticky top-[154px] z-20 mt-3 bg-white/95 backdrop-blur-md lg:top-[118px]'} flex gap-1 overflow-x-auto border-b border-slate-200/80 text-sm font-medium text-slate-600 sm:gap-3`}>
    {sections.map(section => <a key={section.id} href={`#${section.id}`} aria-current={active === section.id ? 'location' : undefined}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = document.getElementById(section.id);
        if (!target) return;
        event.preventDefault();
        setActive(section.id);
        if (scrollLock.current) clearTimeout(scrollLock.current);
        scrollLock.current = setTimeout(() => { scrollLock.current = null; updateActiveRef.current(); }, 850);
        if (!scrollContainerId) window.history.pushState(null, '', `#${section.id}`);
        target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
      }}
      className={`shrink-0 border-b-2 px-2 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--shopnest-action)] ${active === section.id ? 'border-[var(--shopnest-action)] text-[var(--shopnest-action)]' : 'border-transparent hover:text-[var(--shopnest-action)]'}`}>
      {section.label}
    </a>)}
  </nav>;
}
