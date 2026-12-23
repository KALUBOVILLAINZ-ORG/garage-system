'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import styles from '../app/app.module.css';

type Staff = { username: string; demo: boolean; role?: string };

/**
 * Client gate for staff surfaces. The real enforcement is server-side
 * (API mutations require the session cookie); this only avoids showing
 * staff UI to signed-out visitors. Demo mode is labelled, never hidden.
 */
export function StaffGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<'loading' | 'in' | 'out'>('loading');
  const [staff, setStaff] = useState<Staff | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json() as { staff: Staff };
          setStaff(data.staff);
          setState('in');
        } else {
          setState('out');
        }
      })
      .catch(() => { if (!cancelled) setState('out'); });
    return () => { cancelled = true; };
  }, []);

  if (state === 'loading') return <p className={styles.lede}>Checking staff sign-in…</p>;

  if (state === 'out') {
    return (
      <div className={styles.empty}>
        <h2>Staff sign-in required</h2>
        <p>
          The workshop queue, job cards, inventory and settings are staff
          surfaces. Sign in to continue.
        </p>
        <div className={styles.actions} style={{ justifyContent: 'center' }}>
          <Link href="/staff/login" className={styles.primary}>Staff sign in</Link>
          <Link href="/portal" className={styles.secondary}>Customer portal</Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <p className={styles.demoNote} role="note">
        Signed in as <strong>{staff?.username}</strong>{staff?.role ? ` · role: ${staff.role} (proposal)` : ''}
        {staff?.demo ? ' (demo account — set STAFF_USERNAME / STAFF_PASSWORD_HASH for a real deployment)' : ''}.{' '}
        <Link href="/staff">Queue</Link> · <Link href="/staff/calendar">Calendar</Link> · <Link href="/staff/inventory">Inventory</Link> ·{' '}
        <Link href="/staff/settings">Settings</Link> ·{' '}
        <Link href="/staff/customers">Customers</Link> ·{' '}
        <Link href="/staff/reports">Reports</Link> ·{' '}
        <Link href="/staff/outbox">Outbox</Link> ·{' '}
        <Link href="/staff/setup">Setup</Link> · <Link href="/staff/audit">Audit</Link> · <Link href="/staff/users">Users</Link> · <a href="/api/export">Export data</a> ·{' '}
        <button
          type="button"
          className={styles.chip}
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
            router.push('/staff/login');
            router.refresh();
          }}
        >
          Sign out
        </button>
      </p>
      {children}
    </>
  );
}
