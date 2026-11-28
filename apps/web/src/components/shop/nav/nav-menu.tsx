'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { linkClassName } from './styles';
import { PRIMARY_NAVIGATION_LINKS } from './navigation-links';

/** Primary desktop storefront navigation. */
export function NavMenu() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary navigation"
      className="hidden items-center justify-between lg:flex lg:w-[230px]"
    >
      {PRIMARY_NAVIGATION_LINKS.map(({ href, label }) => {
        const active =
          pathname === href ||
          pathname.startsWith(`${href}/`) ||
          (href === '/shop' && pathname.startsWith('/products/'));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={linkClassName}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
