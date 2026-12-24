import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { SetupClient } from './setup-client';
import styles from '../../app.module.css';
export const metadata: Metadata = { title: 'Setup wizard preview — Staff Portal' };
export default function Page() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Setup wizard preview</p>
      <h1 className={styles.title}>Setup wizard preview</h1>
      <p className={styles.lede}>Garage preset, package/module toggles and entitlement gating preview.</p>
      <StaffGate><SetupClient /></StaffGate>
    </main>
  );
}
