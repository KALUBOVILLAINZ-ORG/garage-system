'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BookingCard } from '@/components/booking-card';
import {
  STATUS_LABELS,
  advanceBooking,
  canCancel,
  cancelBooking,
  nextStatus,
  type BookingStatus,
} from '@/lib/bookings';
import { todayIso } from '@/lib/format';
import { useBookings } from '@/lib/use-bookings';
import styles from '../app.module.css';

type Filter = 'active' | 'today' | 'all' | BookingStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'active', label: 'Active queue' },
  { value: 'today', label: 'Today' },
  { value: 'requested', label: 'New requests' },
  { value: 'ready', label: 'Ready' },
  { value: 'all', label: 'All' },
];

export function StaffClient() {
  const { bookings, update, reset, mode } = useBookings();
  const [filter, setFilter] = useState<Filter>('active');
  const [query, setQuery] = useState('');

  const stats = useMemo(() => {
    const list = bookings ?? [];
    return {
      today: list.filter(
        (b) => b.date === todayIso() && b.status !== 'cancelled',
      ).length,
      requested: list.filter((b) => b.status === 'requested').length,
      inWorkshop: list.filter((b) =>
        ['checked-in', 'in-progress', 'quality-check'].includes(b.status),
      ).length,
      ready: list.filter((b) => b.status === 'ready').length,
    };
  }, [bookings]);

  const visible = useMemo(() => {
    if (!bookings) return [];
    const sorted = [...bookings].sort((a, b) =>
      `${a.date}${a.timeSlot}${a.createdAt}`.localeCompare(
        `${b.date}${b.timeSlot}${b.createdAt}`,
      ),
    );
    const needle = query.trim().toLowerCase();
    const searched = needle
      ? sorted.filter((b) =>
          [b.reference, b.customerName, b.phone, b.vehiclePlate]
            .join(' ').toLowerCase().includes(needle))
      : sorted;
    switch (filter) {
      case 'all':
        return searched;
      case 'today':
        return searched.filter((b) => b.date === todayIso());
      case 'active':
        return searched.filter(
          (b) => b.status !== 'completed' && b.status !== 'cancelled',
        );
      default:
        return searched.filter((b) => b.status === filter);
    }
  }, [bookings, filter, query]);

  if (bookings === null) {
    return <p className={styles.lede}>Loading the workshop queue…</p>;
  }

  const apply = (id: string, change: (typeof advanceBooking)) =>
    update(bookings.map((item) => (item.id === id ? change(item) : item)));

  return (
    <>
      <div className={styles.stats} aria-label="Workshop summary">
        <div className={styles.stat}>
          <p className={styles.statValue}>{stats.today}</p>
          <p className={styles.statLabel}>Bookings today</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statValue}>{stats.requested}</p>
          <p className={styles.statLabel}>Awaiting confirmation</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statValue}>{stats.inWorkshop}</p>
          <p className={styles.statLabel}>Vehicles in workshop</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statValue}>{stats.ready}</p>
          <p className={styles.statLabel}>Ready for collection</p>
        </div>
      </div>

      <div className={`${styles.field} ${styles.searchRow}`}>
        <label className={styles.label} htmlFor="staff-search">Search queue</label>
        <input id="staff-search" className={styles.input} type="search"
          placeholder="Reference, name, phone or plate" value={query}
          onChange={(event) => setQuery(event.target.value)} />
      </div>

      <div className={styles.chips} role="group" aria-label="Filter bookings">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`${styles.chip} ${filter === option.value ? styles.chipActive : ''}`}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className={styles.empty}>
          <h2>Nothing in this queue</h2>
          <p>{query ? 'Nothing matches that search in this filter.' : 'New customer bookings will appear here as soon as they are requested.'}</p>
          <div className={styles.actions} style={{ justifyContent: 'center' }}>
            <Link href="/book" className={styles.primary}>
              Create a test booking
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.grid}>
          {visible.map((booking) => {
            const next = nextStatus(booking.status);
            return (
              <BookingCard key={booking.id} booking={booking}>
                <div className={styles.actions}>
                  {next ? (
                    <button
                      type="button"
                      className={styles.primary}
                      onClick={() => apply(booking.id, advanceBooking)}
                    >
                      Move to {STATUS_LABELS[next]}
                    </button>
                  ) : null}
                  {canCancel(booking.status) ? (
                    <button
                      type="button"
                      className={styles.danger}
                      onClick={() => apply(booking.id, cancelBooking)}
                    >
                      Cancel
                    </button>
                  ) : null}
                  <Link href={`/staff/${encodeURIComponent(booking.id)}`} className={styles.secondary}>
                    Job detail
                  </Link>
                  <a
                    className={styles.secondary}
                    href={`tel:${booking.phone.replace(/\s/g, '')}`}
                  >
                    Call customer
                  </a>
                </div>
              </BookingCard>
            );
          })}
        </div>
      )}

      <p className={styles.demoNote}>
        {mode === 'api'
          ? 'Connected to the booking API (PostgreSQL when DATABASE_URL is set, otherwise server demo memory). Status changes PATCH the API and mirror locally for the portal demo.'
          : 'Local demo mode: data lives in this browser. Status changes here update the customer portal immediately.'}{' '}
        <button type="button" className={styles.chip} onClick={reset}>
          Reset demo bookings
        </button>
      </p>
    </>
  );
}
