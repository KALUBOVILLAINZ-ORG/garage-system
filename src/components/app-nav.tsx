'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { garage } from '@/config/garage';
import type { MessageKey } from '@/lib/i18n';
import styles from './app-nav.module.css';
import { LanguageToggle } from './language-toggle';
import { useLocale } from './locale-provider';

const items: { href: string; labelKey: MessageKey }[] = [
  { href: '/', labelKey: 'home' },
  { href: '/services', labelKey: 'services' },
  { href: '/book', labelKey: 'book' },
  { href: '/portal', labelKey: 'portal' },
  { href: '/staff', labelKey: 'staff' },
];

export function AppNav() {
  const pathname = usePathname();
  // First render is the default locale (matches server HTML); the
  // stored locale applies after mount via LocaleProvider.
  const { t } = useLocale();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  return (
    <>
      <header className={styles.header}>
        <Link href="/" className={styles.logo}>
          {garage.name}
        </Link>
        <nav className={styles.desktopNav} aria-label="Primary">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={isActive(item.href) ? styles.activeLink : styles.link}
              aria-current={isActive(item.href) ? 'page' : undefined}
            >
              {t(item.labelKey)}
            </Link>
          ))}
        </nav>
        <div className={styles.headerActions}>
          <LanguageToggle />
          <Link href="/book" className={styles.bookButton}>
            {t('bookService')}
          </Link>
        </div>
      </header>

      <nav className={styles.bottomNav} aria-label="Primary mobile">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(item.href) ? styles.activeTab : styles.tab}
            aria-current={isActive(item.href) ? 'page' : undefined}
          >
            {t(item.labelKey)}
          </Link>
        ))}
      </nav>
    </>
  );
}
