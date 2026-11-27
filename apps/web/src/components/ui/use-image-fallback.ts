'use client';

import { useState } from 'react';

/** A replacement URL gets a fresh attempt without flashing the previous failed image. */
export function useImageFallback(url?: string | null) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return { src: url && url !== failedUrl ? url : null, onError: () => setFailedUrl(url ?? null) };
}
