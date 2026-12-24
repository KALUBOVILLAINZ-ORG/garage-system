import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { PrivacyQueueClient } from './privacy-client';
import styles from '../../app.module.css';

export const metadata: Metadata = { title: 'Privacy rights — Staff Portal' };

export default function StaffPrivacyPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Privacy</p>
      <h1 className={styles.title}>Privacy rights requests</h1>
      <p className={styles.lede}>
        Customer requests under Sri Lanka&apos;s Personal Data Protection
        Act. Owner/manager only. Erasure is a reviewed decision, never an
        instant delete: explain any records retained under a legal duty.
      </p>
      <StaffGate><PrivacyQueueClient /></StaffGate>
    </main>
  );
}
