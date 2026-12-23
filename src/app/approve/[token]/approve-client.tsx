'use client';
import { useEffect, useState } from 'react';
import { formatPrice } from '@/lib/format';
import { loadLocale, t, type Locale } from '@/lib/i18n';
import styles from '../../app.module.css';

type Data = {
  reference: string; vehiclePlate: string; approval: string;
  lines: { id: string; description: string; quantity: number; unitPriceLkr: number }[];
  totals: { totalLkr: number; balanceLkr: number }; demoNote: string;
};
export function ApproveClient({ token }: { token: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [message, setMessage] = useState('');
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocale(loadLocale());
    fetch(`/api/approve/${token}`, { cache: 'no-store' }).then(async (r) => {
      const body = await r.json().catch(() => ({}));
      if (!r.ok) { setMessage(body.error ?? 'Approval link is invalid or expired.'); return; }
      setData(body);
    }).catch(() => setMessage('Could not load this estimate.'));
  }, [token]);
  const decide = async (decision: 'approved' | 'declined') => {
    const r = await fetch(`/api/approve/${token}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok) { setMessage(body.error ?? 'Decision failed.'); return; }
    setMessage(decision === 'approved' ? 'Estimate approved. Thank you.' : 'Estimate declined. The garage will contact you.');
    setData((d) => (d ? { ...d, approval: body.approval } : d));
  };
  if (!data) return <p className={styles.lede} role="status">{message || 'Loading estimate…'}</p>;
  return (
    <section className={styles.invoice} aria-label={t(locale, 'estimate')}>
      <div className={styles.invoiceHead}>
        <div><strong>{t(locale, 'estimate')} · {data.reference}</strong>
          <p>{data.vehiclePlate} · {data.approval}</p></div>
        <button type="button" className={`${styles.chip} print-hide`} onClick={() => window.print()}>
          {t(locale, 'printEstimate')}</button>
      </div>
      {message ? <p className={styles.demoNote} role="status">{message}</p> : null}
      <table className={styles.invoiceTable}><thead><tr>
        <th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Amount</th></tr></thead>
        <tbody>{data.lines.map((l) => (
          <tr key={l.id}><td>{l.description}</td><td>{l.quantity}</td>
            <td>{formatPrice(Math.round(l.quantity * l.unitPriceLkr))}</td></tr>))}
        </tbody></table>
      <p><strong>{t(locale, 'total')}: {formatPrice(data.totals.totalLkr)}</strong> · {t(locale, 'payAtGarage')}</p>
      <ul className={styles.invoiceNotes}><li>{data.demoNote}</li>
        <li>Approving confirms this exact total. Extra work needs a new estimate.</li></ul>
      {data.approval === 'sent' ? (
        <div className={`${styles.actions} print-hide`}>
          <button type="button" className={styles.primary} onClick={() => void decide('approved')}>
            {t(locale, 'approveEstimate')}</button>
          <button type="button" className={styles.danger} onClick={() => void decide('declined')}>
            {t(locale, 'declineEstimate')}</button>
        </div>) : null}
    </section>
  );
}
