import Link from 'next/link';
import { BrandWordmark } from '@/components/shared/brand-wordmark';
import { FOCUS_RING } from './styles';

/** Shared text logo for the storefront header and mobile navigation. */
export function BrandLogo({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="ShopNest home"
      className={`inline-flex min-h-11 shrink-0 items-center rounded text-[25px] min-[360px]:text-[28px] sm:text-[32px] xl:text-[34px] ${FOCUS_RING}`}
    >
      <BrandWordmark />
    </Link>
  );
}
