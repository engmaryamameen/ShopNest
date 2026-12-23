'use client';

import { useState } from 'react';
import Image from 'next/image';
import { PackageIcon } from '@/assets/icons';
import { isFirstPartyImageUrl } from '@/lib/is-first-party-image';

export function OrderItemImage({ src, large = false }: { src?: string | null; large?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-100 bg-white text-slate-300 ${large ? 'size-20 sm:size-28' : 'size-14'}`}>
    {src && !failed ? <Image src={src} alt="" fill sizes={large ? '(min-width: 640px) 112px, 80px' : '56px'} className="object-contain p-1" unoptimized={!isFirstPartyImageUrl(src)} onError={() => setFailed(true)} /> : <PackageIcon className="size-6" />}
  </span>;
}
