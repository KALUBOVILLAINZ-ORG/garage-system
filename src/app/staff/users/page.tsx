import type { Metadata } from 'next';
import { garage } from '@/config/garage';
import { StaffGate } from '@/components/staff-gate';
import styles from '../../app.module.css';
import { UsersClient } from './users-client';

export const metadata: Metadata = { title: `Staff users · ${garage.name}` };
export default function StaffUsersPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name} · Staff</p>
      <h1 className={styles.title}>Staff users</h1>
      <p className={styles.lede}>Owner creates accounts; passwords are hashed, roles enforced server-side. Demo mode is labelled.</p>
      <StaffGate><UsersClient /></StaffGate>
    </main>
  );
}
