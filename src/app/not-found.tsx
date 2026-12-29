import Link from 'next/link';
import styles from './app.module.css';

export default function NotFound() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>404</p>
      <h1 className={styles.title}>Wrong turn</h1>
      <p className={styles.lede}>
        That page does not exist. Head back to the garage or book a service.
      </p>
      <div className={styles.actions}>
        <Link href="/" className={styles.primary}>
          Back home
        </Link>
        <Link href="/book" className={styles.secondary}>
          Book a service
        </Link>
        <Link href="/support" className={styles.secondary}>
          Contact support
        </Link>
      </div>
    </main>
  );
}
