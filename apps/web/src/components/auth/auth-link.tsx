'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useAuthModal } from './auth-modal';

/** Form changes stay in one modal history entry, so Close returns to the shop. */
export function AuthLink(props: ComponentProps<typeof Link>) {
  const modal = useAuthModal();
  return <Link {...props} replace={props.replace ?? Boolean(modal)} />;
}
