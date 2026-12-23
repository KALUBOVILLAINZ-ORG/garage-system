import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { InventoryClient } from './inventory-client';
import { PurchasingClient } from './purchasing-client';
import styles from '../../app.module.css';

export const metadata: Metadata = { title: 'Inventory — Staff Portal' };

export default function InventoryPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Inventory-lite</p>
      <h1 className={styles.title}>Parts stock</h1>
      <p className={styles.lede}>
        Demo parts catalogue with stock movements and reorder flags. Issuing
        a part from a job card decrements stock here. Production stock
        belongs in PostgreSQL with an append-only movement ledger.
      </p>
      <StaffGate>
        <InventoryClient />
        <PurchasingClient />
      </StaffGate>
    </main>
  );
}
