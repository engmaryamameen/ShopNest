'use client';

import { useImageFallback } from '@/components/ui/use-image-fallback';
import { FolderIcon } from '@/components/ui/icons/folder-icon';

export function CategoryThumbnail({
  url,
  className = 'size-12',
  label,
}: {
  url?: string | null;
  className?: string;
  label?: string;
}) {
  const { src, onError } = useImageFallback(url);
  return (
    <span
      className={`${className} grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-slate-400`}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={onError}
          className="h-full w-full object-contain p-0.5"
        />
      ) : label ? (
        <span aria-hidden="true" className="text-lg font-semibold tracking-tight text-[#0077b6]">
          {label
            .split(/\s+/)
            .filter((word) => /\p{L}/u.test(word))
            .slice(0, 2)
            .map((word) => Array.from(word)[0])
            .join('')
            .toLocaleUpperCase()}
        </span>
      ) : (
        <FolderIcon />
      )}
    </span>
  );
}
