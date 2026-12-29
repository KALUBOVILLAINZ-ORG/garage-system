'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { garage } from '@/config/garage';
import { PrivacyAgreementButton } from '@/components/privacy-agreement-dialog';
import { useLocale } from '@/components/locale-provider';
import type { MessageKey } from '@/lib/i18n';
import styles from '../app.module.css';

const CATEGORIES: { id: string; labelKey: MessageKey }[] = [
  { id: 'booking', labelKey: 'catBooking' },
  { id: 'portal', labelKey: 'catPortal' },
  { id: 'payment', labelKey: 'catPayment' },
  { id: 'vehicle', labelKey: 'catVehicle' },
  { id: 'technical', labelKey: 'catTechnical' },
  { id: 'other', labelKey: 'catOther' },
];

export function SupportClient() {
  const { t } = useLocale();
  const [category, setCategory] = useState('booking');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [reference, setReference] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentId, setSentId] = useState('');

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, description, contact, reference, consent }),
      });
      const data = await res.json().catch(() => ({})) as { id?: string; error?: string };
      if (!res.ok || !data.id) { setError(data.error ?? 'Could not send. Please try again or use the support form.'); return; }
      setSentId(data.id);
    } catch {
      setError('Support service unavailable. Please use the support form or WhatsApp below.');
    } finally { setBusy(false); }
  };

  return (
    <>
      <section className={styles.card} aria-label={t('supportChannels')}>
        <h2 className={styles.cardTitle}>{t('supportChannels')}</h2>
        <p className={styles.cardText}>
          {garage.isDemo ? 'Demo support channels — configure real contacts before launch. ' : ''}
          Hours: {garage.support.hours}
        </p>
        <div className={styles.actions}>
          {garage.support.phoneHref ? (
            <a className={styles.secondary} href={garage.support.phoneHref}>{t('call')} {garage.support.phoneDisplay}</a>
          ) : (
            <span className={styles.secondary} aria-disabled="true">{t('call')} {garage.support.phoneDisplay} · coming soon</span>
          )}
          {garage.support.whatsappHref ? (
            <a className={styles.secondary} href={garage.support.whatsappHref} rel="noreferrer">WhatsApp {garage.support.phoneDisplay}</a>
          ) : (
            <span className={styles.secondary} aria-disabled="true">WhatsApp {garage.support.phoneDisplay} · coming soon</span>
          )}
          <a className={styles.secondary} href={`mailto:${garage.support.email}`}>{garage.support.email}</a>
        </div>
      </section>

      {sentId ? (
        <p className={styles.summary} role="status">
          {t('supportSent')} <strong>{sentId}</strong>
        </p>
      ) : (
        <form className={styles.form} onSubmit={onSubmit} noValidate>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="support-category">{t('supportCategory')}</label>
            <select id="support-category" className={styles.input} value={category}
              onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{t(c.labelKey)}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="support-description">{t('supportDescription')}</label>
            <textarea id="support-description" className={styles.input} rows={5} required
              value={description} onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(error)} aria-describedby={error ? 'support-error' : undefined} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="support-contact">
              {t('supportContact')} ({t('optional')})
            </label>
            <input id="support-contact" className={styles.input} autoComplete="email"
              value={contact} onChange={(e) => setContact(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="support-reference">
              {t('supportReference')} ({t('optional')})
            </label>
            <input id="support-reference" className={styles.input}
              value={reference} onChange={(e) => setReference(e.target.value)} />
          </div>
          <label className={styles.hint}>
            <input type="checkbox" checked={consent}
              onChange={(e) => setConsent(e.target.checked)} required />{' '}
            {t('supportConsent')}{' '}
            <PrivacyAgreementButton audience="customer" label={t('customerPrivacyAgreement')} />
          </label>
          {error ? <p className={styles.error} id="support-error" role="alert">{error}</p> : null}
          <div className={`${styles.actions} ${styles.fullWidth}`}>
            <button type="submit" className={styles.primary} disabled={busy}>
              {busy ? t('sending') : t('sendSupportRequest')}
            </button>
            <Link href="/portal" className={styles.secondary}>{t('portal')}</Link>
          </div>
        </form>
      )}
    </>
  );
}
