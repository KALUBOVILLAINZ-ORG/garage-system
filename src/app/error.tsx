'use client';

import Link from 'next/link';
import styles from './app.module.css';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Something went wrong</p>
      <h1 className={styles.title}>That page hit a snag</h1>
      <p className={styles.lede}>
        Your booking data has not been changed by this error. Try again, or
        head back to the home page, or contact support if it keeps happening.
      </p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={reset}>
          Try again
        </button>
        <Link href="/" className={styles.secondary}>Home</Link>
        <Link href="/support" className={styles.secondary}>Contact support</Link>
      </div>
    </main>
  );
}
