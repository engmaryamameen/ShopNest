'use client';

import { useEffect, useRef, useState } from 'react';

export type ProductSection = { id: string; label: string };

export function ProductSectionNav({ sections }: { sections: ProductSection[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const scrollLock = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const targets = sections.map(({ id }) => document.getElementById(id)).filter((element): element is HTMLElement => !!element);
    if (!targets.length) return;
    const updateActive = () => {
      if (scrollLock.current) return;
      let current = targets[0].id;
      for (const target of targets) {
        if (target.getBoundingClientRect().top <= 180) current = target.id;
      }
      setActive(current);
    };
    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);
    return () => { window.removeEventListener('scroll', updateActive); window.removeEventListener('resize', updateActive); if (scrollLock.current) clearTimeout(scrollLock.current); };
  }, [sections]);

  return <nav aria-label="Product sections" className="sticky top-[154px] z-20 mt-3 flex gap-1 overflow-x-auto border-b border-slate-200/80 bg-white/90 text-sm font-medium text-slate-600 backdrop-blur-md lg:top-[118px] sm:gap-3">
    {sections.map(section => <a key={section.id} href={`#${section.id}`} aria-current={active === section.id ? 'location' : undefined}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const target = document.getElementById(section.id);
        if (!target) return;
        event.preventDefault();
        setActive(section.id);
        if (scrollLock.current) clearTimeout(scrollLock.current);
        scrollLock.current = setTimeout(() => { scrollLock.current = null; }, 850);
        window.history.pushState(null, '', `#${section.id}`);
        target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
      }}
      className={`shrink-0 border-b-2 px-2 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--shopnest-action)] ${active === section.id ? 'border-[var(--shopnest-action)] text-[var(--shopnest-action)]' : 'border-transparent hover:text-[var(--shopnest-action)]'}`}>
      {section.label}
    </a>)}
  </nav>;
}
