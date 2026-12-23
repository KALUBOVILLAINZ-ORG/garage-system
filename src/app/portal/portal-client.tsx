'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BookingCard } from '@/components/booking-card';
import { canCancel, cancelBooking, type Booking } from '@/lib/bookings';
import { formatPrice } from '@/lib/format';
import {
  JOB_CARDS_EVENT, jobCardFor, jobTotals, saveJobCard, setApproval,
  type JobCard,
} from '@/lib/job-card';
import { loadSettings } from '@/lib/settings';
import { deriveCustomers, historyLabel } from '@/lib/customers';
import { useBookings } from '@/lib/use-bookings';
import styles from '../app.module.css';

export function PortalClient() {
  const { bookings, update } = useBookings();
  const [reference, setReference] = useState('');
  const [phone, setPhone] = useState('');
  const [tracked, setTracked] = useState<Booking | null>(null);
  const [trackError, setTrackError] = useState('');
  const [trackNote, setTrackNote] = useState('');
  const [cards, setCards] = useState<Record<string, JobCard>>({});

  useEffect(() => {
    if (!bookings) return;
    const reload = () => {
      const next: Record<string, JobCard> = {};
      for (const b of bookings) next[b.id] = jobCardFor(b);
      setCards(next);
    };
    reload();
    window.addEventListener(JOB_CARDS_EVENT, reload);
    return () => window.removeEventListener(JOB_CARDS_EVENT, reload);
  }, [bookings]);

  const visible = useMemo(() => {
    if (!bookings) return [];
    return [...bookings].sort((a, b) =>
      `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`));
  }, [bookings]);

  if (bookings === null) {
    return <p className={styles.lede}>Loading your bookings…</p>;
  }

  const onTrack = async (event: FormEvent) => {
    event.preventDefault();
    setTrackError('');
    setTrackNote('');
    setTracked(null);
    // API verification first (reference + phone); local demo fallback.
    try {
      const res = await fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference: reference.trim(), phone }),
      });
      if (res.ok) {
        const data = await res.json() as { booking: Booking; dataMode: string };
        setTracked(data.booking);
        setTrackNote(`Verified through the tracking API (${data.dataMode}).`);
        if (!bookings.some((b) => b.id === data.booking.id)) {
          update([data.booking, ...bookings]);
        }
        return;
      }
    } catch { /* fall through to local */ }
    const digits = (v: string) => v.replace(/\D/g, '').replace(/^94/, '0');
    const local = bookings.find(
      (b) => b.reference === reference.trim() && digits(b.phone) === digits(phone));
    if (local) {
      setTracked(local);
      setTrackNote('Verified against demo bookings saved in this browser (API had no match).');
    } else {
      setTrackError('No booking matches that reference and phone. Check both and try again.');
    }
  };

  const decide = (booking: Booking, decision: 'approved' | 'declined') => {
    const card = cards[booking.id] ?? jobCardFor(booking);
    try {
      const next = setApproval(card, decision);
      saveJobCard(next);
      setCards((prev) => ({ ...prev, [booking.id]: next }));
    } catch { /* approval state changed elsewhere; reload via event */ }
  };

  const renderEstimate = (booking: Booking) => {
    const card = cards[booking.id];
    if (!card || card.lines.length === 0) return null;
    let tax = { label: 'Tax', ratePercent: 0 };
    try { tax = loadSettings().tax; } catch { /* defaults */ }
    const totals = jobTotals(card, tax);
    return (
      <div className={styles.summary}>
        <strong>Estimate — {card.approval}</strong>
        <ul className={styles.invoiceNotes}>
          {card.lines.map((line) => (
            <li key={line.id}>
              {line.description} × {line.quantity} — {formatPrice(Math.round(line.quantity * line.unitPriceLkr))}
            </li>
          ))}
          <li>Total: <strong>{formatPrice(totals.totalLkr)}</strong>
            {totals.paidLkr > 0 ? ` · Paid ${formatPrice(totals.paidLkr)} · Balance ${formatPrice(totals.balanceLkr)}` : ''}
          </li>
        </ul>
        {card.approval === 'sent' ? (
          <div className={styles.actions}>
            <button type="button" className={styles.primary} onClick={() => decide(booking, 'approved')}>
              Approve estimate
            </button>
            <button type="button" className={styles.danger} onClick={() => decide(booking, 'declined')}>
              Decline
            </button>
          </div>
        ) : null}
        <p className={styles.hint}>
          Demo estimate from this browser. Pay at the garage or by bank
          transfer; no online card payment.
        </p>
      </div>
    );
  };

  return (
    <>
      <form className={styles.form} onSubmit={onTrack} aria-label="Track a booking">
        <div className={styles.field}>
          <label className={styles.label} htmlFor="track-reference">Booking reference</label>
          <input id="track-reference" className={styles.input} placeholder="BK-20261223-001"
            value={reference} onChange={(e) => setReference(e.target.value)} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="track-phone">Phone used for booking</label>
          <input id="track-phone" className={styles.input} type="tel" placeholder="077 123 4567"
            value={phone} onChange={(e) => setPhone(e.target.value)} required
            aria-invalid={Boolean(trackError)}
            aria-describedby={trackError ? 'track-error' : undefined} />
          {trackError ? <p className={styles.error} id="track-error" role="alert">{trackError}</p> : null}
        </div>
        <div className={`${styles.actions} ${styles.fullWidth}`}>
          <button type="submit" className={styles.primary}>Track booking</button>
        </div>
        <p className={`${styles.hint} ${styles.fullWidth}`}>
          Reference + phone verification — no customer account needed.
          {trackNote ? ` ${trackNote}` : ''}
        </p>
      </form>

      {tracked ? (
        <div className={styles.grid}>
          <BookingCard booking={bookings.find((b) => b.id === tracked.id) ?? tracked} showTimeline>
            {renderEstimate(bookings.find((b) => b.id === tracked.id) ?? tracked)}
          </BookingCard>
        </div>
      ) : null}

      <h2 style={{ marginTop: '3rem' }}>Vehicle history</h2>
      <p className={styles.hint}>Service history grouped by vehicle from bookings in this browser/demo API. Cross-garage vehicle passport sharing is a proposal, not built.</p>
      <div className={styles.grid}>
        {deriveCustomers(bookings).flatMap((c) => c.vehicles.map((v) => (
          <article key={`${c.id}-${v.plate}`} className={styles.card}>
            <h3 className={styles.cardTitle}>{v.plate}{v.model ? ` · ${v.model}` : ''}</h3>
            <p className={styles.cardMeta}>{c.name} · {v.bookingCount} visits · last {v.lastVisit}</p>
            <ul>{v.history.map((b) => <li key={b.id}>{historyLabel(b)} ({b.reference})</li>)}</ul>
          </article>
        )))}
      </div>

      <h2 style={{ marginTop: '3rem' }}>Demo bookings in this browser</h2>
      <p className={styles.hint}>
        In the full product this is your signed-in vehicle history. In this
        demo, bookings saved in this browser are shown so the journey can be
        followed end to end.
      </p>

      {visible.length === 0 ? (
        <div className={styles.empty}>
          <h2>No bookings found</h2>
          <p>When you book a service, its live progress will appear here.</p>
          <div className={styles.actions} style={{ justifyContent: 'center' }}>
            <Link href="/book" className={styles.primary}>Book a service</Link>
          </div>
        </div>
      ) : (
        <div className={styles.grid}>
          {visible.map((booking) => (
            <BookingCard key={booking.id} booking={booking} showTimeline>
              {renderEstimate(booking)}
              {canCancel(booking.status) ? (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.danger}
                    onClick={() =>
                      update(bookings.map((item) =>
                        item.id === booking.id ? cancelBooking(item) : item))}
                  >
                    Cancel booking
                  </button>
                </div>
              ) : null}
            </BookingCard>
          ))}
        </div>
      )}
    </>
  );
}
