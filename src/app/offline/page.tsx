import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '../app.module.css';

export const metadata: Metadata = { title: 'Offline' };

export default function OfflinePage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Offline</p>
      <h1 className={styles.title}>You are offline</h1>
      <p className={styles.lede}>
        Booking and job tracking need a connection so your details stay
        current. Reconnect and try again — nothing was submitted.
      </p>
      <div className={styles.actions}>
        <Link href="/" className={styles.primary}>Go to home</Link>
      </div>
    </main>
  );
}
