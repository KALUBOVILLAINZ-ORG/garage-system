'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { BookingCard } from '@/components/booking-card';
import {
  canCancel, cancelBooking, loadBookings, normalisePhone, saveBookings,
  verifiedVehicleHistory, type Booking,
} from '@/lib/bookings';
import { historyLabel } from '@/lib/customers';
import { formatPrice, todayIso } from '@/lib/format';
import {
  JOB_CARDS_EVENT, jobCardFor, jobTotals, saveJobCard, setApproval,
  type JobCard,
} from '@/lib/job-card';
import { loadSettings } from '@/lib/settings';
import {
  consentAllows, grantConsent, loadConsents, revokeConsent, saveConsents,
  type PassportConsent,
} from '@/lib/passport';
import styles from '../app.module.css';

/**
 * Customer portal privacy model: no account, and no browsing. Nothing
 * about any booking is shown until reference + phone verify against the
 * tracking API (or, in the offline demo fallback, an exact local match).
 * After verification only that booking, its estimate, history for the
 * same phone + plate, and passport consent for that plate are shown.
 * Seed/demo bookings and other customers are never listed here.
 */
export function PortalClient() {
  const searchParams = useSearchParams();
  const [reference, setReference] = useState(
    () => searchParams.get('reference')?.slice(0, 40) ?? '');
  const [phone, setPhone] = useState('');
  const [tracked, setTracked] = useState<Booking | null>(null);
  const [history, setHistory] = useState<Booking[]>([]);
  const [card, setCard] = useState<JobCard | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [consents, setConsents] = useState<PassportConsent[]>([]);
  const [passportGarage, setPassportGarage] = useState('');
  const [passportMsg, setPassportMsg] = useState('');
  const [rightsType, setRightsType] = useState('access');
  const [rightsNote, setRightsNote] = useState('');
  const [rightsMsg, setRightsMsg] = useState('');
  const [rightsExport, setRightsExport] = useState('');

  useEffect(() => {
    if (!tracked) return;
    const reload = () => setCard(jobCardFor(tracked));
    reload();
    window.addEventListener(JOB_CARDS_EVENT, reload);
    return () => window.removeEventListener(JOB_CARDS_EVENT, reload);
  }, [tracked]);

  const showVerified = (booking: Booking, past: Booking[], message: string) => {
    setTracked(booking);
    setHistory(past);
    setNote(message);
    try {
      setConsents(loadConsents().filter(
        (c) => c.plate === booking.vehiclePlate.trim().toUpperCase()));
    } catch { setConsents([]); }
  };

  const onTrack = async (event: FormEvent) => {
    event.preventDefault();
    setError(''); setNote(''); setTracked(null); setHistory([]); setBusy(true);
    const ref = reference.trim();
    try {
      const res = await fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: ref, phone }),
      });
      if (res.ok) {
        const data = await res.json() as {
          booking: Booking; history?: Booking[]; dataMode: string;
        };
        showVerified(data.booking, data.history ?? [],
          'Verified. Only this booking is shown — no account needed.');
        setBusy(false);
        return;
      }
      if (res.status !== 404) throw new Error('track failed');
    } catch { /* offline/demo fallback below */ }
    // Offline demo fallback: exact reference + phone match only. Other
    // bookings in browser storage are never rendered.
    try {
      const local = loadBookings(todayIso(), todayIso(1));
      const match = local.find((b) => b.reference === ref
        && normalisePhone(b.phone) === normalisePhone(phone)
        && b.source === 'customer');
      if (match) {
        showVerified(match, verifiedVehicleHistory(
          local.filter((b) => b.source === 'customer'), match),
          'Verified against the booking saved in this browser (demo fallback).');
        setBusy(false);
        return;
      }
    } catch { /* storage unavailable */ }
    setBusy(false);
    setError('No booking matches that reference and phone. Check both and try again.');
  };

  const decide = (decision: 'approved' | 'declined') => {
    if (!tracked) return;
    try {
      const next = setApproval(card ?? jobCardFor(tracked), decision);
      saveJobCard(next);
      setCard(next);
    } catch { /* state changed elsewhere; event reloads */ }
  };

  const onCancel = async () => {
    if (!tracked || !canCancel(tracked.status)) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/bookings/${encodeURIComponent(tracked.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'cancel', phone }),
        });
      if (res.ok) {
        const data = await res.json() as { booking: Booking };
        setTracked(data.booking);
        setBusy(false);
        return;
      }
    } catch { /* local fallback */ }
    try {
      const local = loadBookings(todayIso(), todayIso(1));
      const next = local.map((b) => b.id === tracked.id ? cancelBooking(b) : b);
      saveBookings(next);
      setTracked(cancelBooking(tracked));
    } catch { setError('Could not cancel. Please call the garage.'); }
    setBusy(false);
  };

  const renderEstimate = () => {
    if (!tracked || !card || card.lines.length === 0) return null;
    let tax = { label: 'Tax', ratePercent: 0 };
    try { tax = loadSettings().tax; } catch { /* defaults */ }
    const totals = jobTotals(card, tax);
    return (
      <div className={styles.summary}>
        <strong>Estimate — {card.approval}</strong>
        <ul className={styles.invoiceNotes}>
          {card.lines.map((line) => (
            <li key={line.id}>
              {line.description} × {line.quantity} —{' '}
              {formatPrice(Math.round(line.quantity * line.unitPriceLkr))}
            </li>
          ))}
          <li>Total: <strong>{formatPrice(totals.totalLkr)}</strong>
            {totals.paidLkr > 0
              ? ` · Paid ${formatPrice(totals.paidLkr)} · Balance ${formatPrice(totals.balanceLkr)}`
              : ''}
          </li>
        </ul>
        {card.approval === 'sent' ? (
          <div className={styles.actions}>
            <button type="button" className={styles.primary}
              onClick={() => decide('approved')}>Approve estimate</button>
            <button type="button" className={styles.danger}
              onClick={() => decide('declined')}>Decline</button>
          </div>
        ) : null}
        <p className={styles.hint}>
          Pay at the garage or by bank transfer; no online card payment.
        </p>
      </div>
    );
  };

  return (
    <>
      <section className={styles.panel} aria-label="Track your booking">
        <h2 className={styles.sectionTitle}>Track your booking</h2>
        <p className={styles.hint}>
          Enter the reference from your booking confirmation and the phone
          number you booked with. Only your booking is shown — other
          customers&apos; bookings are never listed here.
        </p>
        <form className={styles.form} onSubmit={onTrack}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="track-reference">
              Booking reference
            </label>
            <input id="track-reference" className={styles.input}
              placeholder="BK-20261223-001" autoComplete="off"
              value={reference}
              onChange={(e) => setReference(e.target.value)} required />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="track-phone">
              Phone used for booking
            </label>
            <input id="track-phone" className={styles.input} type="tel"
              placeholder="077 123 4567" autoComplete="tel"
              value={phone} onChange={(e) => setPhone(e.target.value)}
              required aria-invalid={Boolean(error)}
              aria-describedby={error ? 'track-error' : undefined} />
            {error ? (
              <p className={styles.error} id="track-error" role="alert">{error}</p>
            ) : null}
          </div>
          <div className={`${styles.actions} ${styles.fullWidth}`}>
            <button type="submit" className={styles.primary} disabled={busy}>
              {busy ? 'Checking…' : 'Track booking'}
            </button>
            <Link href="/book" className={styles.secondary}>Book a service</Link>
          </div>
          {note ? (
            <p className={`${styles.hint} ${styles.fullWidth}`} role="status">{note}</p>
          ) : null}
        </form>
      </section>

      {!tracked ? (
        <div className={styles.empty}>
          <h2>Your booking stays private</h2>
          <p>
            There is no public list of bookings to browse. Verify with your
            reference and phone above to see your job progress, estimate
            and vehicle history.
          </p>
        </div>
      ) : (
        <>
          <div className={styles.grid}>
            <BookingCard booking={tracked} showTimeline>
              {renderEstimate()}
              {canCancel(tracked.status) ? (
                <div className={styles.actions}>
                  <button type="button" className={styles.danger}
                    disabled={busy} onClick={onCancel}>
                    Cancel booking
                  </button>
                </div>
              ) : null}
            </BookingCard>
          </div>

          <h2 className={styles.sectionTitle}>History for {tracked.vehiclePlate}</h2>
          {history.length === 0 ? (
            <p className={styles.hint}>
              No earlier visits found for this vehicle and phone number.
            </p>
          ) : (
            <div className={styles.grid}>
              {history.map((b) => (
                <article key={b.id} className={styles.card}>
                  <h3 className={styles.cardTitle}>{historyLabel(b)}</h3>
                  <p className={styles.cardMeta}>{b.reference} · {b.status}</p>
                </article>
              ))}
            </div>
          )}

          <h2 className={styles.sectionTitle}>Your privacy rights</h2>
          <p className={styles.hint}>
            Under Sri Lanka&apos;s Personal Data Protection Act you can
            request access to your data, correction, erasure, restriction,
            objection, or stop marketing. Requests are reviewed by staff;
            records the law requires us to keep may be retained, with the
            reason explained. See the <Link href="/privacy">privacy notice</Link>.
          </p>
          <form className={styles.form} aria-label="Privacy rights request"
            onSubmit={async (e) => {
              e.preventDefault(); setRightsMsg(''); setRightsExport('');
              try {
                const res = await fetch('/api/privacy-rights', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    type: rightsType, reference: tracked.reference,
                    phone, note: rightsNote,
                  }),
                });
                const data = await res.json() as {
                  message?: string; error?: string;
                  export?: unknown;
                };
                if (!res.ok) throw new Error(data.error ?? 'Request failed.');
                setRightsMsg(data.message ?? 'Request received and queued for review.');
                if (data.export) {
                  setRightsExport(JSON.stringify(data.export, null, 2));
                }
              } catch (err) {
                setRightsMsg(err instanceof Error ? err.message : 'Request failed. Please call the garage.');
              }
            }}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="rights-type">Request</label>
              <select id="rights-type" className={styles.select}
                value={rightsType} onChange={(e) => setRightsType(e.target.value)}>
                <option value="access">Access / export my data</option>
                <option value="rectification">Correct my data</option>
                <option value="erasure">Erase my data</option>
                <option value="restriction">Restrict processing</option>
                <option value="objection">Object to processing</option>
                <option value="marketing-opt-out">Stop marketing messages</option>
              </select>
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="rights-note">
                Details <span className={styles.hint}>(optional)</span>
              </label>
              <input id="rights-note" className={styles.input} maxLength={500}
                value={rightsNote} onChange={(e) => setRightsNote(e.target.value)}
                placeholder="e.g. Correct my phone number" />
            </div>
            <div className={`${styles.actions} ${styles.fullWidth}`}>
              <button type="submit" className={styles.primary}>Send request</button>
            </div>
            {rightsMsg ? (
              <p className={`${styles.hint} ${styles.fullWidth}`} role="status">{rightsMsg}</p>
            ) : null}
            {rightsExport ? (
              <pre className={`${styles.summary} ${styles.fullWidth}`}
                style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {rightsExport}
              </pre>
            ) : null}
          </form>

          <h2 className={styles.sectionTitle}>
            Vehicle passport — preview (proposal)
          </h2>
          <p className={styles.hint}>
            Proposal preview only: no cross-garage network exists yet. If
            built, you would choose which garage can see the service
            history for {tracked.vehiclePlate}, for how long, and revoke
            any time. Consents below are saved only in this browser.
          </p>
          <form className={styles.form} aria-label="Grant passport consent preview"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                const consent = grantConsent({
                  plate: tracked.vehiclePlate, garageName: passportGarage,
                  scopes: ['service-history'], days: 30,
                });
                const all = [consent, ...loadConsents()];
                saveConsents(all);
                setConsents(all.filter((c) => c.plate === consent.plate));
                setPassportMsg(
                  `Preview consent granted for ${consent.plate} to ${consent.garageName} until ${consent.expiresAt.slice(0, 10)} (this browser only).`);
              } catch (err) {
                setPassportMsg(err instanceof Error ? err.message : 'Could not grant consent.');
              }
            }}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="passport-plate">Vehicle plate</label>
              <input id="passport-plate" className={styles.input}
                value={tracked.vehiclePlate} readOnly />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="passport-garage">
                Garage to share service history with
              </label>
              <input id="passport-garage" className={styles.input}
                value={passportGarage}
                onChange={(e) => setPassportGarage(e.target.value)} required />
            </div>
            <div className={`${styles.actions} ${styles.fullWidth}`}>
              <button type="submit" className={styles.primary}>
                Grant 30-day preview consent
              </button>
            </div>
            {passportMsg ? (
              <p className={`${styles.hint} ${styles.fullWidth}`} role="status">
                {passportMsg}
              </p>
            ) : null}
          </form>
          {consents.length > 0 ? (
            <div className={styles.grid}>
              {consents.map((c) => (
                <article key={c.id} className={c.plate === tracked.vehiclePlate ? styles.card : styles.card}>
                  <h3 className={styles.cardTitle}>{c.plate} → {c.garageName}</h3>
                  <p className={styles.cardMeta}>
                    {c.scopes.join(', ')} · until {c.expiresAt.slice(0, 10)} ·{' '}
                    {consentAllows(c, 'service-history') ? 'active (preview)' : 'revoked/expired'}
                  </p>
                  {consentAllows(c, 'service-history') ? (
                    <button type="button" className={styles.danger}
                      onClick={() => {
                        const all = loadConsents().map(
                          (x) => x.id === c.id ? revokeConsent(x) : x);
                        saveConsents(all);
                        setConsents(all.filter((x) => x.plate === c.plate));
                      }}>
                      Revoke
                    </button>
                  ) : null}
                </article>
              ))}
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
