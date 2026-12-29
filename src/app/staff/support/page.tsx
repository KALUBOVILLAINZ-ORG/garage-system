import type { Metadata } from 'next';
import { StaffSupportClient } from './support-client';
import styles from '../../app.module.css';

export const metadata: Metadata = { title: 'Support inbox — Staff Portal' };

export default function StaffSupportPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Support</p>
      <h1 className={styles.title}>Support inbox</h1>
      <p className={styles.lede}>
        Issues reported through the support channels. Contact details
        are shown only to roles with support access and are used only
        to follow up the request.
      </p>
      <StaffSupportClient />
    </main>
  );
}
