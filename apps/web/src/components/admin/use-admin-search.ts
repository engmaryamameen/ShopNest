'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { AdminSearchResult } from '@/lib/api-types';
import { ADMIN_PAGES } from './admin-pages';

export type AdminSearchItem = Omit<AdminSearchResult, 'kind'> & {
  kind: AdminSearchResult['kind'] | 'page';
};
export const ADMIN_SEARCH_GROUPS: Record<AdminSearchItem['kind'], string> = {
  page: 'Pages',
  category: 'Categories',
  product: 'Products',
  order: 'Orders',
  vendor: 'Vendors',
  user: 'People',
  review: 'Reviews',
  promotion: 'Promotions',
  return: 'Returns',
};

export function useAdminSearch({
  isSuperAdmin,
  demoEnabled,
}: {
  isSuperAdmin: boolean;
  demoEnabled: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState<{ term: string; items: AdminSearchResult[] }>({
    term: '',
    items: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const term = query.trim();
  const pages = useMemo(
    () =>
      ADMIN_PAGES.filter(
        (page) =>
          (isSuperAdmin || page.href !== '/admin/admins') &&
          (demoEnabled || page.href !== '/admin/demo-data'),
      ),
    [isSuperAdmin, demoEnabled],
  );
  const matches: AdminSearchItem[] = [
    ...pages
      .filter((page) => term && page.title.toLocaleLowerCase().includes(term.toLocaleLowerCase()))
      .slice(0, 5)
      .map((page) => ({
        id: page.href,
        kind: 'page' as const,
        title: page.title,
        description: 'Admin page',
        href: page.href,
      })),
    ...(records.term === term ? records.items : []),
  ];
  const visible = open && term.length > 0;
  useEffect(() => {
    let current = true;
    setRecords({ term, items: [] });
    setError(false);
    setActive(-1);
    if (term.length < 2) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = window.setTimeout(() => {
      api
        .adminSearch(term)
        .then((items) => {
          if (current) setRecords({ term, items });
        })
        .catch(() => {
          if (current) setError(true);
        })
        .finally(() => {
          if (current) setLoading(false);
        });
    }, 250);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [term, attempt]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLocaleLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
        setOpen(true);
      }
    }
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    window.addEventListener('keydown', shortcut);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('keydown', shortcut);
      document.removeEventListener('pointerdown', outside);
    };
  }, []);
  useEffect(() => {
    if (active >= 0)
      document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listId]);
  function select(item: AdminSearchItem) {
    setQuery('');
    setOpen(false);
    setRecords({ term: '', items: [] });
    setActive(-1);
    router.push(item.href);
  }
  function keyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      setQuery('');
      setOpen(false);
      setActive(-1);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (matches.length)
        setActive((current) =>
          event.key === 'ArrowDown'
            ? (current + 1) % matches.length
            : (current <= 0 ? matches.length : current) - 1,
        );
    } else if (event.key === 'Enter' && visible && matches.length) {
      event.preventDefault();
      select(matches[Math.max(0, active)]);
    }
  }
  return {
    root,
    input,
    listId,
    query,
    term,
    visible,
    matches,
    active,
    loading: term.length >= 2 && (records.term !== term || loading),
    error: records.term === term && error,
    select,
    keyDown,
    focus: () => setOpen(true),
    change: (value: string) => {
      setQuery(value);
      setOpen(true);
      setActive(-1);
    },
    close: () => setOpen(false),
    retry: () => setAttempt((current) => current + 1),
  };
}
