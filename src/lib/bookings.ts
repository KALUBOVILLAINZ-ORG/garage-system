import { garage } from '../config/garage.ts';
import { makeConsent, type ConsentRecord } from './privacy.ts';

/**
 * Demo booking domain.
 *
 * This module is deliberately storage-agnostic: pure types, validation and
 * status rules that can later sit in front of PostgreSQL unchanged. The
 * browser persistence below exists only so the demo hero journey
 * (book -> portal -> staff) works end to end without a backend. It is NOT
 * production storage, authentication or payment handling.
 */

export type BookingStatus =
  | 'requested'
  | 'confirmed'
  | 'checked-in'
  | 'in-progress'
  | 'quality-check'
  | 'ready'
  | 'completed'
  | 'cancelled';

export const STATUS_LABELS: Record<BookingStatus, string> = {
  requested: 'Requested',
  confirmed: 'Confirmed',
  'checked-in': 'Checked in',
  'in-progress': 'In progress',
  'quality-check': 'Quality check',
  ready: 'Ready for collection',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

/** Ordered happy-path stages shown in the customer portal timeline. */
export const STATUS_FLOW: BookingStatus[] = [
  'requested',
  'confirmed',
  'checked-in',
  'in-progress',
  'quality-check',
  'ready',
  'completed',
];

const NEXT_STATUS: Partial<Record<BookingStatus, BookingStatus>> = {
  requested: 'confirmed',
  confirmed: 'checked-in',
  'checked-in': 'in-progress',
  'in-progress': 'quality-check',
  'quality-check': 'ready',
  ready: 'completed',
};

export function nextStatus(status: BookingStatus): BookingStatus | null {
  return NEXT_STATUS[status] ?? null;
}

export function canCancel(status: BookingStatus): boolean {
  return status === 'requested' || status === 'confirmed';
}

export type Booking = {
  id: string;
  reference: string;
  serviceId: string;
  customerName: string;
  phone: string;
  vehiclePlate: string;
  vehicleModel: string;
  date: string; // yyyy-mm-dd
  timeSlot: string;
  notes: string;
  status: BookingStatus;
  createdAt: string; // ISO timestamp
  source: 'seed' | 'customer';
  consent?: ConsentRecord;
};

export type BookingInput = {
  serviceId: string;
  customerName: string;
  phone: string;
  vehiclePlate: string;
  vehicleModel: string;
  date: string;
  timeSlot: string;
  notes: string;
  /** Explicit consent to booking processing (privacy notice). */
  privacyConsent: boolean;
  /** Optional marketing opt-in; never required, default false. */
  marketingOptIn: boolean;
};

export type BookingErrors = Partial<Record<keyof BookingInput, string>>;

export function serviceById(serviceId: string) {
  return garage.services.find((service) => service.id === serviceId);
}

function isClosedDay(isoDate: string): boolean {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return false;
  const weekday = new Date(year, month - 1, day).getDay();
  return garage.booking.closedWeekdays.includes(weekday);
}

/** How many active bookings already occupy a date + slot. */
export function slotLoad(
  bookings: Booking[],
  date: string,
  timeSlot: string,
): number {
  return bookings.filter(
    (booking) =>
      booking.date === date &&
      booking.timeSlot === timeSlot &&
      booking.status !== 'cancelled' &&
      booking.status !== 'completed',
  ).length;
}

export function isSlotFull(
  bookings: Booking[],
  date: string,
  timeSlot: string,
): boolean {
  return slotLoad(bookings, date, timeSlot) >= garage.booking.capacityPerSlot;
}

export function validateBooking(
  input: BookingInput,
  existing: Booking[],
  today: string,
): BookingErrors {
  const errors: BookingErrors = {};
  const service = serviceById(input.serviceId);

  if (!service) {
    errors.serviceId = 'Choose a service.';
  } else if (!service.bookableOnline) {
    errors.serviceId = `${service.name} is booked by consultation — please call us.`;
  }

  if (input.customerName.trim().length < 2) {
    errors.customerName = 'Enter your name.';
  }

  const phoneDigits = input.phone.replace(/[\s()-]/g, '');
  if (!/^\+?\d{9,15}$/.test(phoneDigits)) {
    errors.phone = 'Enter a valid phone number, e.g. 077 123 4567.';
  }

  if (input.vehiclePlate.trim().length < 4) {
    errors.vehiclePlate = 'Enter the vehicle number plate.';
  }

  if (!input.date) {
    errors.date = 'Choose a date.';
  } else if (input.date < today) {
    errors.date = 'Choose today or a future date.';
  } else if (isClosedDay(input.date)) {
    errors.date = `We are closed that day (${garage.openingHours}).`;
  }

  if (!garage.booking.timeSlots.includes(input.timeSlot)) {
    errors.timeSlot = 'Choose a time slot.';
  } else if (
    input.date &&
    !errors.date &&
    isSlotFull(existing, input.date, input.timeSlot)
  ) {
    errors.timeSlot = 'That slot is fully booked — choose another time.';
  }

  if (input.notes.length > 500) {
    errors.notes = 'Keep notes under 500 characters.';
  }

  if (input.privacyConsent !== true) {
    errors.privacyConsent =
      'Please accept the privacy notice so we can process your booking.';
  }

  return errors;
}

export function makeReference(date: string, sequence: number): string {
  const compact = date.replaceAll('-', '');
  return `BK-${compact}-${String(sequence).padStart(3, '0')}`;
}

export function createBooking(
  input: BookingInput,
  existing: Booking[],
  now = new Date(),
): Booking {
  const sameDay = existing.filter((b) => b.date === input.date).length;
  // Unguessable suffix: sequential references alone would let attackers
  // enumerate the day's bookings and brute-force phone pairs.
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return {
    id: `booking-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    reference: `${makeReference(input.date, sameDay + 1)}-${suffix}`,
    serviceId: input.serviceId,
    customerName: input.customerName.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120),
    phone: input.phone.trim(),
    vehiclePlate: input.vehiclePlate.trim().toUpperCase(),
    vehicleModel: input.vehicleModel.trim(),
    date: input.date,
    timeSlot: input.timeSlot,
    notes: input.notes.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 500),
    status: 'requested',
    createdAt: now.toISOString(),
    source: 'customer',
    consent: makeConsent(input.marketingOptIn === true, now),
  };
}

export function advanceBooking(booking: Booking): Booking {
  const next = nextStatus(booking.status);
  return next ? { ...booking, status: next } : booking;
}

export function cancelBooking(booking: Booking): Booking {
  return canCancel(booking.status)
    ? { ...booking, status: 'cancelled' }
    : booking;
}

/** Normalise a phone for comparison (+94 / 0 prefixes treated alike). */
export function normalisePhone(value: string): string {
  return value.replace(/\D/g, '').replace(/^94/, '0');
}

/**
 * Privacy boundary for the customer portal: given a booking already
 * verified by reference + phone, return only other bookings for the
 * same phone AND same vehicle plate. Nothing else may be shown to a
 * customer who has no account.
 */
export function verifiedVehicleHistory(
  bookings: Booking[],
  verified: Booking,
): Booking[] {
  const phone = normalisePhone(verified.phone);
  const plate = verified.vehiclePlate.trim().toUpperCase();
  return bookings
    .filter((b) => b.id !== verified.id
      && normalisePhone(b.phone) === phone
      && b.vehiclePlate.trim().toUpperCase() === plate)
    .sort((a, b) => `${b.date}${b.timeSlot}`.localeCompare(`${a.date}${a.timeSlot}`));
}

/** Demo seed bookings, dated relative to today so the demo never looks stale. */
export function seedBookings(today: string, tomorrow: string): Booking[] {
  const base = {
    notes: '',
    createdAt: new Date().toISOString(),
    source: 'seed' as const,
  };
  return [
    {
      ...base,
      id: 'seed-1',
      reference: makeReference(today, 1),
      serviceId: 'full-service',
      customerName: 'Demo Customer — Nimal',
      phone: '077 000 0001',
      vehiclePlate: 'CAB-4821',
      vehicleModel: 'Toyota Corolla',
      date: today,
      timeSlot: garage.booking.timeSlots[0],
      status: 'in-progress',
    },
    {
      ...base,
      id: 'seed-2',
      reference: makeReference(today, 2),
      serviceId: 'body-wash',
      customerName: 'Demo Customer — Sanduni',
      phone: '077 000 0002',
      vehiclePlate: 'WP-KX-9214',
      vehicleModel: 'Honda Vezel',
      date: today,
      timeSlot: garage.booking.timeSlots[1],
      status: 'ready',
    },
    {
      ...base,
      id: 'seed-3',
      reference: makeReference(tomorrow, 1),
      serviceId: 'vehicle-repair',
      customerName: 'Demo Customer — Kasun',
      phone: '077 000 0003',
      vehiclePlate: 'CBA-1730',
      vehicleModel: 'Suzuki Wagon R',
      date: tomorrow,
      timeSlot: garage.booking.timeSlots[0],
      status: 'confirmed',
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Browser persistence (demo only)                                     */
/* ------------------------------------------------------------------ */

export const STORAGE_KEY = 'garage-demo-bookings-v1';
export const BOOKINGS_EVENT = 'garage-bookings-changed';

export function loadBookings(today: string, tomorrow: string): Booking[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Booking[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Corrupt/blocked storage falls back to seed data below.
  }
  const seeded = seedBookings(today, tomorrow);
  saveBookings(seeded);
  return seeded;
}

export function saveBookings(bookings: Booking[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Storage may be unavailable (private mode); demo continues in memory.
  }
  window.dispatchEvent(new Event(BOOKINGS_EVENT));
}

export function resetBookings(today: string, tomorrow: string): Booking[] {
  const seeded = seedBookings(today, tomorrow);
  saveBookings(seeded);
  return seeded;
}
