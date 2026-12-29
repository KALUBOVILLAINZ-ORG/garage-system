'use client';

import Link from 'next/link';
import { garage } from '@/config/garage';
import { useLocale } from '@/components/locale-provider';
import styles from './site-footer.module.css';

/** Single site footer: garage meta on the left, utility links integrated
 * into the same wrapping row. Rendered once from the root layout. */
export function SiteFooter() {
  const { t } = useLocale();
  return (
    <footer className={styles.footer}>
      <span>© {new Date().getFullYear()} {garage.companyName} · {garage.name}</span>
      <span>{garage.address}</span>
      <span>{garage.openingHours}</span>
      <span>{garage.phoneDisplay}</span>
      {garage.isDemo ? <span>{t('demoPreset')}</span> : null}
      <nav className={styles.links} aria-label="Footer">
        <Link href="/privacy">Privacy notice</Link>
        <Link href="/portal">Customer Portal</Link>
        <Link href="/support">Support</Link>
        <Link href="/credits">Credits</Link>
      </nav>
    </footer>
  );
}
