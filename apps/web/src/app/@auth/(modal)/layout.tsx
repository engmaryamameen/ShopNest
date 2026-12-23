'use client';

import type { ReactNode } from 'react';
import { AuthModal } from '@/components/auth/auth-modal';

export default function OverlayModalLayout({ children }: { children: ReactNode }) {
  return <AuthModal>{children}</AuthModal>;
}
