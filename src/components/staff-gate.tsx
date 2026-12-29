'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import styles from '../app/app.module.css';
import {
  PrivacyAgreementButton, PrivacyAgreementDialog,
} from './privacy-agreement-dialog';
import { useLocale } from './locale-provider';
import { STAFF_PRIVACY_AGREEMENT_VERSION } from '@/lib/privacy-agreements';

type Staff = { username: string; demo: boolean; role?: string };

/**
 * Client gate for staff surfaces. The real enforcement is server-side
 * (API mutations require the session cookie); this only avoids showing
 * staff UI to signed-out visitors. Demo mode is labelled, never hidden.
 */
export function StaffGate({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const router = useRouter();
  const [state, setState] = useState<'loading' | 'in' | 'out'>('loading');
  const [staff, setStaff] = useState<Staff | null>(null);
  const [ackRequired, setAckRequired] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json() as { staff: Staff };
          setStaff(data.staff);
          setState('in');
          fetch('/api/privacy-ack', { cache: 'no-store' })
            .then(async (ackRes) => {
              if (cancelled) return;
              if (ackRes.ok) {
                const ack = await ackRes.json() as { required: boolean };
                setAckRequired(ack.required);
              } else setAckRequired(true);
            })
            .catch(() => { if (!cancelled) setAckRequired(true); });
        } else {
          setState('out');
        }
      })
      .catch(() => { if (!cancelled) setState('out'); });
    return () => { cancelled = true; };
  }, []);

  if (state === 'loading') return <p className={styles.lede}>{t('loading')}</p>;

  if (state === 'out') {
    return (
      <div className={styles.empty}>
        <h2>{t('staffGateTitle')}</h2>
        <p>{t('staffGateText')}</p>
        <div className={styles.actions} style={{ justifyContent: 'center' }}>
          <Link href="/login" className={styles.primary}>{t('signIn')}</Link>
        </div>
      </div>
    );
  }

  if (ackRequired === null) {
    return <p className={styles.lede}>{t('loading')}</p>;
  }

  if (ackRequired) {
    return (
      <div className={styles.empty}>
        <h2>{t('staffAckTitle')}</h2>
        <p>{t('staffAckText')}</p>
        <PrivacyAgreementDialog
          audience="staff"
          open
          mandatory
          acceptLabel={t('iAcknowledge')}
          onClose={() => {}}
          declineLabel={t('signOut')}
          onDecline={async () => {
            await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
            router.push('/login');
            router.refresh();
          }}
          onAccept={async () => {
            const res = await fetch('/api/privacy-ack', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ version: STAFF_PRIVACY_AGREEMENT_VERSION }),
            });
            if (!res.ok) {
              const data = await res.json().catch(() => ({})) as { error?: string };
              throw new Error(data.error ?? 'Could not record acknowledgement.');
            }
            setAckRequired(false);
          }}
        />
      </div>
    );
  }

  return (
    <>
      <div className={styles.demoNote} role="note">
        Signed in as <strong>{staff?.username}</strong>{staff?.role ? ` · role: ${staff.role} (proposal)` : ''}
        {staff?.demo ? ' (demo account — set STAFF_USERNAME / STAFF_PASSWORD_HASH for a real deployment)' : ''}.{' '}
        <Link href="/staff">Queue</Link> · <Link href="/staff/calendar">Calendar</Link> · <Link href="/staff/inventory">Inventory</Link> ·{' '}
        <Link href="/staff/settings">Settings</Link> ·{' '}
        <Link href="/staff/customers">Customers</Link> ·{' '}
        <Link href="/staff/reports">Reports</Link> ·{' '}
        <Link href="/staff/outbox">Outbox</Link> ·{' '}
        <Link href="/staff/setup">Setup</Link> · <Link href="/staff/audit">Audit</Link> · <Link href="/staff/users">Users</Link> · <Link href="/staff/privacy">Privacy</Link> · <Link href="/staff/support">Support inbox</Link> · <PrivacyAgreementButton audience="staff" label={t('readStaffAgreement')} /> · <a href="/api/export">Export data</a> ·{' '}
        <button
          type="button"
          className={styles.chip}
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
            router.push('/login');
            router.refresh();
          }}
        >
          {t('signOut')}
        </button>
      </div>
      {children}
    </>
  );
}
