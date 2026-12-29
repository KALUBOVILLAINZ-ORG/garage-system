'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import styles from '../app.module.css';
import { PrivacyAgreementButton } from '@/components/privacy-agreement-dialog';
import { useLocale } from '@/components/locale-provider';

export function StaffLoginClient() {
  const { t } = useLocale();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demo, setDemo] = useState<{ username: string; password: string } | null>(null);

  useEffect(() => {
    fetch('/api/auth/login', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data: { demoLogin: boolean; demoUsername: string | null; demoPassword: string | null }) => {
        if (data.demoLogin && data.demoUsername && data.demoPassword) {
          setDemo({ username: data.demoUsername, password: data.demoPassword });
        }
      })
      .catch(() => {});
  }, []);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        setError(data.error ?? 'Sign-in failed.');
        return;
      }
      router.push('/staff');
      router.refresh();
    } catch {
      setError('Sign-in service unavailable. Check the server is running.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {demo ? (
        <p className={styles.demoNote} role="note">
          Demo account (non-production only): username{' '}
          <strong>{demo.username}</strong> or email <strong>demo@kalubovillainz.example</strong>, password <strong>{demo.password}</strong>.
          Real deployments set STAFF_USERNAME and STAFF_PASSWORD_HASH and
          disable the demo login.
        </p>
      ) : null}
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="staff-identifier">{t('emailOrUsername')}</label>
          <input
            id="staff-identifier" className={styles.input} autoComplete="username" inputMode="email"
            placeholder="you@example.com or username"
            value={identifier} onChange={(e) => setIdentifier(e.target.value)} required
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="staff-password">{t('password')}</label>
          <input
            id="staff-password" className={styles.input} type="password"
            autoComplete="current-password"
            value={password} onChange={(e) => setPassword(e.target.value)} required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'login-error' : undefined}
          />
          {error ? <p className={styles.error} id="login-error" role="alert">{error}</p> : null}
        </div>
        <div className={`${styles.actions} ${styles.fullWidth}`}>
          <button type="submit" className={styles.primary} disabled={busy}>
            {busy ? t('signingIn') : t('signIn')}
          </button>
        </div>
      </form>
      <div className={styles.hint}>
        <PrivacyAgreementButton audience="staff" label={t('readStaffAgreement')} />
        {' '}— acknowledgement of the current version is required after sign-in,
        before entering the Staff Portal.
      </div>
    </>
  );
}
