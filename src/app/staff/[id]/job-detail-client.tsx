'use client';

import Link from 'next/link';
import { BookingCard } from '@/components/booking-card';
import { garage } from '@/config/garage';
import {
  STATUS_LABELS,
  advanceBooking,
  canCancel,
  cancelBooking,
  nextStatus,
} from '@/lib/bookings';
import { estimateForBooking } from '@/lib/estimate';
import { formatDate, formatPrice } from '@/lib/format';
import { useBookings } from '@/lib/use-bookings';
import styles from '../../app.module.css';

export function JobDetailClient({ id }: { id: string }) {
  const { bookings, update } = useBookings();
  if (bookings === null) return <p className={styles.lede}>Loading job…</p>;
  const booking = bookings.find((b) => b.id === id || b.reference === id);
  if (!booking) {
    return (
      <div className={styles.empty}>
        <h2>Job not found</h2>
        <p>This booking is not in the demo data saved in this browser.</p>
        <div className={styles.actions} style={{ justifyContent: 'center' }}>
          <Link href="/staff" className={styles.primary}>Back to staff queue</Link>
        </div>
      </div>
    );
  }
  const estimate = estimateForBooking(booking);
  const next = nextStatus(booking.status);
  const apply = (change: typeof advanceBooking) =>
    update(bookings.map((item) => (item.id === booking.id ? change(item) : item)));

  return (
    <>
      <div className={styles.actions}>
        <Link href="/staff" className={styles.secondary}>← Staff queue</Link>
        <button type="button" className={styles.secondary} onClick={() => window.print()}>
          Print estimate / receipt
        </button>
      </div>
      <BookingCard booking={booking} showTimeline>
        <div className={styles.actions}>
          {next ? (
            <button type="button" className={styles.primary} onClick={() => apply(advanceBooking)}>
              Move to {STATUS_LABELS[next]}
            </button>
          ) : null}
          {canCancel(booking.status) ? (
            <button type="button" className={styles.danger} onClick={() => apply(cancelBooking)}>
              Cancel booking
            </button>
          ) : null}
          <a className={styles.secondary} href={`tel:${booking.phone.replace(/\s/g, '')}`}>
            Call customer
          </a>
        </div>
      </BookingCard>

      <section className={styles.invoice} aria-label="Estimate and receipt">
        <div className={styles.invoiceHead}>
          <div>
            <h2>{garage.name}</h2>
            <p>{garage.address} · {garage.phone}</p>
            {garage.isDemo ? <p>Demo preset — not a real garage or tax invoice.</p> : null}
          </div>
          <div>
            <p><strong>Estimate</strong></p>
            <p>{booking.reference}</p>
            <p>{formatDate(booking.date)} · {booking.timeSlot}</p>
          </div>
        </div>
        <p>
          {booking.customerName} · {booking.phone}<br />
          {booking.vehiclePlate}{booking.vehicleModel ? ` · ${booking.vehicleModel}` : ''}
        </p>
        <table className={styles.invoiceTable}>
          <thead><tr><th scope="col">Item</th><th scope="col">Amount</th></tr></thead>
          <tbody>
            {estimate.lines.map((line) => (
              <tr key={line.label}><td>{line.label}</td><td>{formatPrice(line.amountLkr)}</td></tr>
            ))}
            <tr><th scope="row">Guide total</th><td><strong>{formatPrice(estimate.totalLkr)}</strong></td></tr>
          </tbody>
        </table>
        <ul className={styles.invoiceNotes}>
          {estimate.notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      </section>
    </>
  );
}
