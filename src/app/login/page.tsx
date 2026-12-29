import type { Metadata } from 'next';
import { StaffLoginClient } from './login-client';
import styles from '../app.module.css';

export const metadata: Metadata = { title: 'Staff Portal sign in' };

export default function LoginPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal</p>
      <h1 className={styles.title}>Staff Portal sign in</h1>
      <p className={styles.lede}>
        Sign in with your staff email or username. Workshop queue, job
        cards, inventory and settings live behind staff sign-in.
        Customers track bookings in the Customer Portal with their
        reference and phone number — no account needed.
      </p>
      <StaffLoginClient />
    </main>
  );
}
