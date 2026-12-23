'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BOOKINGS_EVENT,
  STORAGE_KEY,
  loadBookings,
  resetBookings,
  saveBookings,
  type Booking,
} from './bookings';
import { todayIso } from './format';

/**
 * Shared demo booking state. Every front (book / portal / staff) reads and
 * writes the same browser store, so a booking made in one place appears in
 * the others, including across tabs via the `storage` event.
 */
export function useBookings() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);

  useEffect(() => {
    const reload = () => setBookings(loadBookings(todayIso(), todayIso(1)));
    reload();
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) reload();
    };
    window.addEventListener(BOOKINGS_EVENT, reload);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(BOOKINGS_EVENT, reload);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const update = useCallback((next: Booking[]) => {
    setBookings(next);
    saveBookings(next);
  }, []);

  const reset = useCallback(() => {
    setBookings(resetBookings(todayIso(), todayIso(1)));
  }, []);

  return { bookings, update, reset };
}
