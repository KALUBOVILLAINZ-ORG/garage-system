import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { ModuleGate } from '@/components/module-gate';
import { ReportsClient } from './reports-client';
import styles from '../../app.module.css';
export const metadata: Metadata = { title: 'Reports — Staff Portal' };
export default function Page() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Reports</p>
      <h1 className={styles.title}>Reports</h1>
      <p className={styles.lede}>Daily sales, pending payments, status counts and service mix.</p>
      <StaffGate><ModuleGate module="reports"><ReportsClient /></ModuleGate></StaffGate>
    </main>
  );
}
