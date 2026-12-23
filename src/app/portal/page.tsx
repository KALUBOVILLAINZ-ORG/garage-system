import type { Metadata } from 'next';
import { garage } from '@/config/garage';
import styles from '../app.module.css';
import { PortalClient } from './portal-client';

export const metadata: Metadata = {
  title: `Customer portal · ${garage.name}`,
  description: 'Track your vehicle booking and job progress.',
};

export default function PortalPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name}</p>
      <h1 className={styles.title}>Your vehicle, live</h1>
      <p className={styles.lede}>
        Follow your booking from request to ready-for-collection. When the
        workshop updates your job, this page updates with it.
      </p>
      <PortalClient />
    </main>
  );
}
