import styles from './app.module.css';

export default function Loading() {
  return (
    <main id="main-content" className={styles.page} aria-busy="true">
      <p className={styles.lede}>Loading…</p>
    </main>
  );
}
