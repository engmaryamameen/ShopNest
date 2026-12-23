'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { api } from '@/lib/api';
import { recommendationTrackingAllowed, rememberRecommendation } from '@/lib/recommendation-attribution';

/** An impression needs 50% visibility for a continuous second in a visible tab. */
export function RecommendationExposure({ product, token, children }: {
  product: { id: string; slug: string };
  token?: string | null;
  children: ReactNode;
}) {
  const element = useRef<HTMLDivElement>(null);
  const recorded = useRef(new Set<string>());
  useEffect(() => {
    if (!token || !recommendationTrackingAllowed() || !element.current || typeof IntersectionObserver === 'undefined') return;
    const key = `${token}:${product.id}`;
    let visible = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => { if (timer) clearTimeout(timer); timer = undefined; };
    const check = () => {
      stop();
      if (!visible || document.visibilityState !== 'visible' || recorded.current.has(key)) return;
      timer = setTimeout(() => {
        recorded.current.add(key);
        void api.recordRecommendationEvent({ token, productId: product.id, type: 'impression' }).catch(() => recorded.current.delete(key));
      }, 1000);
    };
    const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5); check(); }, { threshold: [0, 0.5] });
    observer.observe(element.current);
    document.addEventListener('visibilitychange', check);
    return () => { stop(); observer.disconnect(); document.removeEventListener('visibilitychange', check); };
  }, [token, product.id]);

  function interact(event: React.MouseEvent<HTMLDivElement>) {
    if (!token || !recommendationTrackingAllowed()) return;
    const control = (event.target as Element).closest('button, a');
    if (!control) return;
    rememberRecommendation(`/products/${product.slug}`, token);
    const label = control.getAttribute('aria-label') ?? '';
    if (control instanceof HTMLAnchorElement || /^(View |Preview )/.test(label)) {
      void api.recordRecommendationEvent({ token, productId: product.id, type: 'click' }).catch(() => undefined);
    }
  }
  return <div ref={element} className="min-w-0 h-full" onClickCapture={interact}>{children}</div>;
}
