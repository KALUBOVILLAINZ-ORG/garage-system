import type { Metadata } from 'next';
import { StaffLoginClient } from './login-client';
import styles from '../../app.module.css';

export const metadata: Metadata = { title: 'Staff sign in' };

export default function StaffLoginPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff</p>
      <h1 className={styles.title}>Sign in</h1>
      <p className={styles.lede}>
        Workshop queue, job cards, inventory and settings live behind staff
        sign-in. Customers track bookings in the portal with their
        reference and phone number — no account needed.
      </p>
      <StaffLoginClient />
    </main>
  );
}
