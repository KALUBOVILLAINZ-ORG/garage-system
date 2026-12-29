import type { Metadata } from 'next';
import { SupportClient } from './support-client';
import styles from '../app.module.css';

export const metadata: Metadata = { title: 'Support' };

export default function SupportPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Kalubovillainz · Support</p>
      <h1 className={styles.title}>Support</h1>
      <p className={styles.lede}>
        Something wrong with a booking, the Customer Portal, or this
        site? Report it here and we will follow up through our support
        channels. For urgent breakdowns, call us directly.
      </p>
      <SupportClient />
    </main>
  );
}
