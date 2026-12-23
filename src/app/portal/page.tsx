import type { Metadata } from 'next';
import { Suspense } from 'react';
import { garage } from '@/config/garage';
import styles from '../app.module.css';
import { PortalClient } from './portal-client';
import { PortalHeader } from './portal-header';

export const metadata: Metadata = {
  title: `Customer Portal · ${garage.name}`,
  description: 'Privately track your own booking with reference and phone verification.',
};

export default function PortalPage() {
  return (
    <main id="main-content" className={styles.page}>
      <PortalHeader />
      <Suspense fallback={<p className={styles.lede}>Loading Customer Portal…</p>}>
        <PortalClient />
      </Suspense>
    </main>
  );
}
