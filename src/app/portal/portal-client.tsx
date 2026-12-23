'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookingCard } from '@/components/booking-card';
import { canCancel, cancelBooking } from '@/lib/bookings';
import { useBookings } from '@/lib/use-bookings';
import styles from '../app.module.css';

export function PortalClient() {
  const { bookings, update } = useBookings();
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    if (!bookings) return [];
    const sorted = [...bookings].sort((a, b) =>
      `${a.date}${a.timeSlot}`.localeCompare(`${b.date}${b.timeSlot}`),
    );
    const needle = query.trim().toLowerCase();
    if (!needle) return sorted;
    return sorted.filter((booking) =>
      [booking.reference, booking.phone, booking.vehiclePlate, booking.customerName]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );
  }, [bookings, query]);

  if (bookings === null) {
    return <p className={styles.lede}>Loading your bookings…</p>;
  }

  return (
    <>
      <div className={`${styles.field}`} style={{ marginTop: '2rem', maxWidth: '28rem' }}>
        <label className={styles.label} htmlFor="portal-search">
          Find a booking
        </label>
        <input
          id="portal-search"
          className={styles.input}
          type="search"
          placeholder="Reference, phone or plate"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <p className={styles.hint}>
          In the full product this is your signed-in vehicle history. In this
          demo, bookings saved in this browser are shown.
        </p>
      </div>

      {visible.length === 0 ? (
        <div className={styles.empty}>
          <h2>No bookings found</h2>
          <p>
            {query
              ? 'Nothing matches that search yet. Check the reference or book a service.'
              : 'When you book a service, its live progress will appear here.'}
          </p>
          <div className={styles.actions} style={{ justifyContent: 'center' }}>
            <Link href="/book" className={styles.primary}>
              Book a service
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.grid}>
          {visible.map((booking) => (
            <BookingCard key={booking.id} booking={booking} showTimeline>
              <div className={styles.actions}>
                <Link href={`/staff/${encodeURIComponent(booking.id)}`} className={styles.secondary}>
                  View estimate
                </Link>
              </div>
              {canCancel(booking.status) ? (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.danger}
                    onClick={() =>
                      update(
                        bookings.map((item) =>
                          item.id === booking.id ? cancelBooking(item) : item,
                        ),
                      )
                    }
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
