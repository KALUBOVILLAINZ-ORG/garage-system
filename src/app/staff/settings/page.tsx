import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { SettingsClient } from './settings-client';
import styles from '../../app.module.css';

export const metadata: Metadata = { title: 'Garage settings — Staff Portal' };

export default function SettingsPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Setup preview</p>
      <h1 className={styles.title}>Garage settings</h1>
      <p className={styles.lede}>
        Profile, branding, services, booking rules and tax — configuration,
        not code forks. This preview persists in your browser and exports
        JSON; production settings belong in the database behind staff auth.
      </p>
      <StaffGate>
        <SettingsClient />
      </StaffGate>
    </main>
  );
}
