import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { ModuleGate } from '@/components/module-gate';
import { OutboxClient } from './outbox-client';
import styles from '../../app.module.css';
export const metadata: Metadata = { title: 'Notification outbox — Staff Portal' };
export default function Page() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Notification outbox</p>
      <h1 className={styles.title}>Notification outbox</h1>
      <p className={styles.lede}>Queued WhatsApp/SMS/email templates. Nothing sends without a provider.</p>
      <StaffGate><ModuleGate module="notifications"><OutboxClient /></ModuleGate></StaffGate>
    </main>
  );
}
