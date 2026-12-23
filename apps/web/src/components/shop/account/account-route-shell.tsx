'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useUserStore, type UserIdentity } from '@/store/user.store';
import { AccountWorkspace } from './account-workspace';

export function AccountRouteShell({ children, user, vendorStatus }: {
  children: ReactNode;
  user: UserIdentity | null;
  vendorStatus: string | null;
}) {
  const pathname = usePathname();
  const storedUser = useUserStore((state) => state.user);
  const activeUser = user ?? storedUser;
  const inAccountArea = pathname === '/account' || pathname.startsWith('/account/') || pathname === '/orders' || pathname.startsWith('/orders/');
  const protectedAccountRoute = pathname === '/orders' || pathname === '/account' || pathname.startsWith('/account/');

  // Account pages redirect guests in their own server routes. Render the stable
  // navigation shell immediately while that route resolves, rather than letting
  // a temporarily missing layout identity remove the whole sidebar.
  if (!inAccountArea || (!activeUser && !protectedAccountRoute)) return children;

  return <AccountWorkspace
    fullName={activeUser?.fullName ?? null}
    email={activeUser?.email ?? ''}
    avatarUrl={activeUser?.avatarUrl}
    verified={Boolean(activeUser?.emailVerifiedAt)}
    vendorStatus={vendorStatus}
  >{children}</AccountWorkspace>;
}
