import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { ModuleGate } from '@/components/module-gate';
import { CustomersClient } from './customers-client';
import styles from '../../app.module.css';
export const metadata: Metadata = { title: 'Customers — Staff Portal' };
export default function Page() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Customers</p>
      <h1 className={styles.title}>Customers</h1>
      <p className={styles.lede}>Customer and vehicle records with service history.</p>
      <StaffGate><ModuleGate module="customers"><CustomersClient /></ModuleGate></StaffGate>
    </main>
  );
}
