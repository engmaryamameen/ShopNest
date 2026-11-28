'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  GridIcon,
  MenuIcon,
  OfferBadgeIcon,
  TagIcon,
} from '@/assets/icons';
import type { HeaderCategory } from './types';
import { FOCUS_RING } from './styles';
import { INFORMATION_NAVIGATION_LINKS, PRIMARY_NAVIGATION_LINKS } from './navigation-links';
import { useMobileMenuSections } from './use-mobile-menu-sections';

const sectionClass = `flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left text-base font-medium text-slate-900 transition-colors hover:bg-sky-50 motion-reduce:transition-none ${FOCUS_RING}`;
const categoryClass = `flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] leading-5 text-slate-600 transition-colors hover:bg-sky-50 hover:text-[var(--shopnest-action)] motion-reduce:transition-none ${FOCUS_RING}`;

/** The drawer's root menu; deeper category levels keep their own focused pane. */
export function MobileMenuHome({
  categories,
  hasChildren,
  onExpand,
  onChoose,
}: {
  categories: HeaderCategory[];
  hasChildren: (id: string) => boolean;
  onExpand: (id: string) => void;
  onChoose: () => void;
}) {
  const pathname = usePathname();
  const sections = useMobileMenuSections();
  return (
    <div className="pb-4">
      {PRIMARY_NAVIGATION_LINKS.filter((link) => link.href !== '/shop').map((link) => {
        const Icon = link.href === '/brands' ? TagIcon : OfferBadgeIcon;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onChoose}
            aria-current={pathname === link.href ? 'page' : undefined}
            className={`${sectionClass} border-b border-slate-100 aria-[current=page]:text-[var(--shopnest-action)]`}
          >
            <Icon className="size-[22px] shrink-0 text-[var(--shopnest-action)]" />
            {link.label}
            <ArrowRightIcon className="ml-auto size-[18px] shrink-0 -rotate-45 text-slate-400" />
          </Link>
        );
      })}
      <button
        type="button"
        aria-expanded={sections.expanded.shop}
        aria-controls={sections.sectionId('shop')}
        onClick={() => sections.toggle('shop')}
        className={sectionClass}
      >
        <GridIcon className="size-[22px] shrink-0 text-[var(--shopnest-action)]" />
        Shop
        <ChevronDownIcon
          className={`ml-auto size-[18px] text-slate-500 transition-transform duration-200 motion-reduce:transition-none ${sections.expanded.shop ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        id={sections.sectionId('shop')}
        inert={!sections.expanded.shop}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${sections.expanded.shop ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-2 pb-3">
            {categories.length > 1 && (
              <div className="flex justify-end px-3">
                <Link
                  href="/shop"
                  aria-label="View all products"
                  onClick={onChoose}
                  className={`mb-1 inline-flex min-h-9 items-center rounded text-[13px] font-medium text-[var(--shopnest-action)] hover:underline ${FOCUS_RING}`}
                >
                  View all
                </Link>
              </div>
            )}
            <ul>
              {categories.map((category) => {
                const content = (
                  <>
                    {category.imageUrl ? (
                      <span className="relative size-8 shrink-0 overflow-hidden rounded-full bg-white">
                        <Image
                          src={category.imageUrl}
                          alt=""
                          fill
                          sizes="32px"
                          className="object-contain p-0.5"
                        />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-50"
                      >
                        <GridIcon className="size-4 text-slate-400" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">{category.name}</span>
                    {hasChildren(category.id) && (
                      <ChevronRightIcon className="size-4 shrink-0 text-slate-400" />
                    )}
                  </>
                );
                return (
                  <li key={category.id}>
                    {hasChildren(category.id) ? (
                      <button
                        type="button"
                        aria-label={`Open ${category.name} categories`}
                        onClick={() => onExpand(category.id)}
                        className={categoryClass}
                      >
                        {content}
                      </button>
                    ) : (
                      <Link
                        href={`/shop?category=${encodeURIComponent(category.slug)}`}
                        onClick={onChoose}
                        className={categoryClass}
                      >
                        {content}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={sections.expanded.more}
        aria-controls={sections.sectionId('more')}
        onClick={() => sections.toggle('more')}
        className={`${sectionClass} border-t border-slate-100`}
      >
        <MenuIcon className="size-[22px] shrink-0 text-[var(--shopnest-action)]" />
        More
        <ChevronDownIcon
          className={`ml-auto size-[18px] text-slate-500 transition-transform duration-200 motion-reduce:transition-none ${sections.expanded.more ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        id={sections.sectionId('more')}
        inert={!sections.expanded.more}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${sections.expanded.more ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <ul className="px-2 pb-2">
            {INFORMATION_NAVIGATION_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={onChoose}
                  aria-current={pathname === link.href ? 'page' : undefined}
                  className={`${categoryClass} aria-[current=page]:text-[var(--shopnest-action)]`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
