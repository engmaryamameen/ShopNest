'use client';

import { useRef, useState, type MouseEvent } from 'react';
import Image from 'next/image';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';
import type { ProductDetailResponse } from '@/lib/api-types';
import { getProductBadges, ProductBadgeList } from './product-status-badge';
import { ProductShareDialog } from './product-share-dialog';

export function ProductGallery({ images, name, product, compact = false }: {
  images: Array<{ url: string; altText: string | null }>;
  name: string;
  product?: ProductDetailResponse;
  compact?: boolean;
}) {
  const [selected, setSelected] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const gallery = useRef<HTMLElement>(null);
  const [zoom, setZoom] = useState<{ x: number; y: number; top: number; left: number } | null>(null);
  const [zoomVisible, setZoomVisible] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  function updateZoom(event: MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const clamp = (value: number) => Math.min(0.75, Math.max(0.25, value));
    const panelHeight = Math.min(window.innerHeight * 0.7, 560);
    const offsetY = Math.max(16 - rect.top, Math.min(0, window.innerHeight - 16 - panelHeight - rect.top));
    const galleryRight = gallery.current?.getBoundingClientRect().right ?? rect.right;
    const gap = window.innerWidth >= 1024 ? 64 : 32;
    setZoom({ x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height), top: rect.top + offsetY, left: galleryRight + gap });
    setZoomVisible(true);
  }
  const available = images.filter(image => !failed.includes(image.url));
  const index = Math.min(selected, Math.max(available.length - 1, 0));
  const image = available[index];
  const move = (direction: number) => setSelected((index + direction + available.length) % available.length);
  const control = 'flex size-11 items-center justify-center rounded-md border border-slate-200 bg-white text-[#141414] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <section ref={gallery} aria-label="Product images" className="relative min-w-0">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-3">
      {available.length > 1 && <div className="order-2 flex gap-3 overflow-x-auto pb-2 md:order-1 md:max-h-[min(70vh,560px)] md:w-16 md:shrink-0 md:flex-col md:overflow-y-auto md:overflow-x-hidden md:p-1" aria-label="Choose a product image">
        {available.map((img, i) => <button key={`${img.url}-${i}`} type="button" onClick={() => setSelected(i)} aria-label={`View product image ${i + 1}`} aria-pressed={index === i} className={`relative size-14 shrink-0 overflow-hidden rounded-md bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--shopnest-action)] ${index === i ? 'ring-2 ring-inset ring-[var(--shopnest-action)]' : 'ring-1 ring-inset ring-slate-200'}`}>
          <Image src={img.url} alt="" fill sizes="56px" className="object-contain p-1" unoptimized={!isFirstPartyImageUrl(img.url)} onError={() => setFailed(current => current.includes(img.url) ? current : [...current, img.url])} />
        </button>)}
      </div>}
      <div className="order-1 flex min-w-0 flex-1 items-stretch gap-3 md:order-2 md:w-full">
        <div onMouseMove={image && !compact ? updateZoom : undefined} onMouseLeave={() => setZoomVisible(false)} className={`relative min-w-0 flex-1 overflow-hidden rounded-lg border border-slate-100 bg-white ${compact ? 'aspect-[4/5] max-h-[min(68dvh,580px)]' : 'aspect-[3/4] sm:aspect-[4/5]'}`}>
          {image ? <Image src={image.url} alt={image.altText ?? name} fill sizes="(max-width: 768px) 80vw, 42vw" priority className="object-contain p-4" unoptimized={!isFirstPartyImageUrl(image.url)} onError={() => setFailed(current => [...current, image.url])} /> : <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">Image unavailable</div>}
          {product && <div className="absolute left-3 top-3 z-10 max-w-[calc(100%_-_24px)]"><ProductBadgeList badges={getProductBadges(product)} /></div>}
          {image && zoom && <div aria-hidden="true" className={`pointer-events-none absolute hidden h-1/2 w-1/2 border border-sky-500/40 bg-sky-100/30 transition-opacity duration-200 motion-reduce:transition-none md:block ${zoomVisible ? 'opacity-100' : 'opacity-0'}`} style={{ left: `${zoom.x * 100}%`, top: `${zoom.y * 100}%`, transform: 'translate(-50%, -50%)' }} />}
        </div>
        {(product || available.length > 1) && <div className="flex shrink-0 flex-col justify-between gap-4">
          {product && <button type="button" className={control} onClick={() => setShareUrl(new URL(`/products/${encodeURIComponent(product.slug)}`, window.location.origin).toString())} aria-label={`Share ${name}`} title="Share product"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5"><path d="M12 16V3m0 0 4 4m-4-4L8 7M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg></button>}
          {available.length > 1 && <div className="flex flex-col gap-4">
            <button type="button" className={control} onClick={() => move(-1)} aria-label="Previous product image"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-6"><path d="m15 18-6-6 6-6" /></svg></button>
            <button type="button" className={control} onClick={() => move(1)} aria-label="Next product image"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-6"><path d="m9 18 6-6-6-6" /></svg></button>
          </div>}
        </div>}
      </div>
      </div>
      {image && zoom && <div aria-hidden="true" className={`pointer-events-none fixed z-30 hidden h-[min(70vh,560px)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl transition-[opacity,visibility] duration-200 motion-reduce:transition-none md:block ${zoomVisible ? 'visible opacity-100' : 'invisible opacity-0'}`} style={{ top: zoom.top, left: zoom.left, width: Math.max(0, window.innerWidth - zoom.left - 16) }}>
        <Image src={image.url} alt="" fill sizes="(max-width: 768px) 0px, 50vw" className="object-contain p-4" unoptimized={!isFirstPartyImageUrl(image.url)} style={{ transform: 'scale(2)', transformOrigin: `${(zoom.x - 0.25) * 200}% ${(zoom.y - 0.25) * 200}%` }} />
      </div>}
      {shareUrl && product && <ProductShareDialog name={product.name} imageUrl={product.imageUrl} url={shareUrl} onClose={() => setShareUrl(null)} />}
    </section>
  );
}
