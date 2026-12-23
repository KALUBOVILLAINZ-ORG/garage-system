import type { Metadata } from 'next';
import { Suspense } from 'react';
import { garage } from '@/config/garage';
import styles from '../app.module.css';
import { PortalClient } from './portal-client';

export const metadata: Metadata = {
  title: `Customer Portal · ${garage.name}`,
  description: 'Privately track your own booking with reference and phone verification.',
};

export default function PortalPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name} · Customer Portal</p>
      <h1 className={styles.title}>Customer Portal</h1>
      <p className={styles.lede}>
        Follow your booking from request to ready-for-collection. Verify
        with your reference and phone — only your booking is ever shown.
      </p>
      <Suspense fallback={<p className={styles.lede}>Loading Customer Portal…</p>}>
        <PortalClient />
      </Suspense>
    </main>
  );
}
