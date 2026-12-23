import type { Metadata } from 'next';
import { garage } from '@/config/garage';
import styles from '../app.module.css';
import { StaffClient } from './staff-client';
import { StaffGate } from '@/components/staff-gate';

export const metadata: Metadata = {
  title: `Staff queue · ${garage.name}`,
  description: 'Workshop booking queue and job status board.',
};

export default function StaffPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name} · Staff</p>
      <h1 className={styles.title}>Workshop queue</h1>
      <p className={styles.lede}>
        Confirm requests, move vehicles through the workshop, and mark them
        ready. Customers see every change in their portal.
      </p>
      <StaffGate><StaffClient /></StaffGate>
    </main>
  );
}
