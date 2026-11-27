import { AuthShowcase } from './auth-showcase';
import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './auth.module.css';
import { BrandWordmark } from '@/components/shared/brand-wordmark';

export function AuthLayout({ children, showHeader = true }: { children: ReactNode; showHeader?: boolean }) {
  return <main className={styles.page}>
    {showHeader && <header className={styles.authHeader}>
      <nav aria-label="ShopNest">
        <Link href="/shop" className={styles.authWordmark} aria-label="ShopNest home">
          <BrandWordmark />
        </Link>
      </nav>
    </header>}
    <div className={`${styles.shell} ${styles.loginShell}`}>
      <section className={`${styles.panel} ${styles.loginPanel}`}>{children}</section>
      <AuthShowcase />
    </div>
  </main>;
}
