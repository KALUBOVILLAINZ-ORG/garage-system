'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { garage } from '@/config/garage';
import styles from './app-nav.module.css';
import { LanguageToggle } from './language-toggle';

const items = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/book', label: 'Book' },
  { href: '/portal', label: 'Customer Portal' },
  { href: '/staff', label: 'Staff Portal' },
];

export function AppNav() {
  const pathname = usePathname();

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
              {item.label}
            </Link>
          ))}
        </nav>
        <LanguageToggle />
        <Link href="/book" className={styles.bookButton}>
          Book a service
        </Link>
      </header>

      <nav className={styles.bottomNav} aria-label="Primary mobile">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(item.href) ? styles.activeTab : styles.tab}
            aria-current={isActive(item.href) ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </>
  );
}