import type { Metadata } from 'next';
import { Suspense } from 'react';
import { garage } from '@/config/garage';
import styles from '../app.module.css';
import { BookingForm } from './booking-form';
import { BookHeader } from './book-header';

export const metadata: Metadata = {
  title: `Book a service · ${garage.name}`,
  description: 'Request a service booking online.',
};

export default function BookPage() {
  return (
    <main id="main-content" className={styles.page}>
      <BookHeader />
      <Suspense fallback={<p className={styles.lede}>Loading booking form…</p>}>
        <BookingForm />
      </Suspense>
    </main>
  );
}
