import type { Metadata } from 'next';
import { Suspense } from 'react';
import { garage } from '@/config/garage';
import styles from '../app.module.css';
import { BookingForm } from './booking-form';

export const metadata: Metadata = {
  title: `Book a service · ${garage.name}`,
  description: 'Request a service booking online.',
};

export default function BookPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name}</p>
      <h1 className={styles.title}>Book a service</h1>
      <p className={styles.lede}>
        Choose a service and a time that suits you. We confirm every request
        before work begins — no payment is taken online.
      </p>
      {garage.isDemo ? (
        <p className={styles.demoNote}>
          Demo garage: this booking is saved only in your browser so you can
          follow it through the customer portal and staff queue.
        </p>
      ) : null}
      <Suspense fallback={<p className={styles.lede}>Loading booking form…</p>}>
        <BookingForm />
      </Suspense>
    </main>
  );
}
