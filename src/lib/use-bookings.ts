'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BOOKINGS_EVENT,
  STORAGE_KEY,
  loadBookings,
  resetBookings,
  saveBookings,
  type Booking,
} from './bookings';
import { todayIso } from './format';

export type DataMode = 'loading' | 'api' | 'local-demo';
export type StaffIdentity = { username: string; demo: boolean };

/**
 * Booking state with API-first, local-fallback behaviour:
 * - Signed-in staff: bookings load from GET /api/bookings (PostgreSQL when
 *   DATABASE_URL is set, otherwise the server demo-memory repository) and
 *   status changes PATCH the API.
 * - Everyone else / API unavailable: the browser demo store, labelled as
 *   such in the UI, with cross-tab sync so book -> portal -> staff works.
 * API-created bookings are mirrored into the local store so the customer
 * portal demo journey keeps working on the same device.
 */
export function useBookings() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [mode, setMode] = useState<DataMode>('loading');
  const [staff, setStaff] = useState<StaffIdentity | null>(null);
  const modeRef = useRef<DataMode>('loading');
  const bookingsRef = useRef<Booking[] | null>(null);
  useEffect(() => { bookingsRef.current = bookings; }, [bookings]);

  const loadLocal = useCallback(() => {
    setBookings(loadBookings(todayIso(), todayIso(1)));
    if (modeRef.current !== 'api') {
      modeRef.current = 'local-demo';
      setMode('local-demo');
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const me = await fetch('/api/auth/me', { cache: 'no-store' });
      if (me.ok) {
        const { staff: identity } = await me.json() as { staff: StaffIdentity };
        setStaff(identity);
        const res = await fetch('/api/bookings', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json() as { bookings: Booking[] };
          // Merge: API is source of truth for staff; keep local-only demo
          // bookings visible so nothing silently disappears.
          const local = loadBookings(todayIso(), todayIso(1));
          const apiIds = new Set(data.bookings.map((b) => b.id));
          const merged = [
            ...data.bookings,
            ...local.filter((b) => !apiIds.has(b.id)
              && !data.bookings.some((a) => a.reference === b.reference)),
          ];
          setBookings(merged);
          saveBookings(merged);
          modeRef.current = 'api';
          setMode('api');
          return;
        }
      } else {
        setStaff(null);
      }
    } catch {
      // API unreachable (offline/static preview): local demo fallback.
    }
    loadLocal();
  }, [loadLocal]);

  useEffect(() => {
    // Initial sync with API/local external store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && modeRef.current !== 'api') loadLocal();
    };
    const onLocal = () => {
      if (modeRef.current !== 'api') loadLocal();
    };
    window.addEventListener(BOOKINGS_EVENT, onLocal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(BOOKINGS_EVENT, onLocal);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh, loadLocal]);

  /** Replace state; in API mode, push status changes to the API too. */
  const update = useCallback((next: Booking[]) => {
    const previous = bookingsRef.current ?? [];
    setBookings(next);
    saveBookings(next);
    if (modeRef.current === 'api') {
      for (const booking of next) {
        const before = previous.find((b) => b.id === booking.id);
        if (before && before.status !== booking.status) {
          const action = booking.status === 'cancelled' ? 'cancel' : 'advance';
          void fetch(`/api/bookings/${encodeURIComponent(booking.id)}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action }),
          }).catch(() => { /* local mirror already updated; refresh reconciles */ });
        }
      }
    }
  }, []);

  const reset = useCallback(() => {
    setBookings(resetBookings(todayIso(), todayIso(1)));
  }, []);

  return { bookings, update, reset, mode, staff, refresh };
}

/** POST a booking to the API; returns null when unavailable (local fallback). */
export async function createBookingViaApiClient(
  input: Record<string, unknown>,
): Promise<Booking | null> {
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      },
      body: JSON.stringify(input),
    });
    if (!res.ok) return null;
    const data = await res.json() as { booking: Booking };
    return data.booking;
  } catch {
    return null;
  }
}
