import {
  createBooking,
  seedBookings,
  type Booking,
  type BookingInput,
  type BookingStatus,
} from '../lib/bookings.ts';
import { todayIso } from '../lib/format.ts';
import { getDbPool } from './db.ts';
import { decryptField, encryptField, phoneBlindIndex } from './field-crypto.ts';

export type BookingFilter = { status?: BookingStatus; date?: string; query?: string };

export interface BookingsRepository {
  readonly mode: 'demo-memory' | 'postgresql';
  list(filter?: BookingFilter): Promise<Booking[]>;
  get(idOrReference: string): Promise<Booking | null>;
  create(input: BookingInput, idempotencyKey?: string): Promise<{ booking: Booking; created: boolean }>;
  updateStatus(id: string, status: BookingStatus): Promise<Booking | null>;
}

function matches(booking: Booking, filter: BookingFilter = {}): boolean {
  if (filter.status && booking.status !== filter.status) return false;
  if (filter.date && booking.date !== filter.date) return false;
  if (filter.query) {
    const haystack = [booking.reference, booking.customerName, booking.phone, booking.vehiclePlate]
      .join(' ').toLowerCase();
    if (!haystack.includes(filter.query.toLowerCase())) return false;
  }
  return true;
}

/** Demo repository: process memory, seeded. Data resets on restart. */
export class MemoryBookingsRepository implements BookingsRepository {
  readonly mode = 'demo-memory' as const;
  private bookings: Booking[];
  private idempotency = new Map<string, string>();

  constructor(seed = true) {
    this.bookings = seed ? seedBookings(todayIso(), todayIso(1)) : [];
  }

  async list(filter?: BookingFilter) {
    return this.bookings.filter((b) => matches(b, filter)).map((b) => ({ ...b }));
  }
  async get(idOrReference: string) {
    const found = this.bookings.find((b) => b.id === idOrReference || b.reference === idOrReference);
    return found ? { ...found } : null;
  }
  async create(input: BookingInput, idempotencyKey?: string) {
    if (idempotencyKey) {
      const existingId = this.idempotency.get(idempotencyKey);
      if (existingId) {
        const existing = await this.get(existingId);
        if (existing) return { booking: existing, created: false };
      }
    }
    const booking = createBooking(input, this.bookings);
    this.bookings.push(booking);
    if (idempotencyKey) this.idempotency.set(idempotencyKey, booking.id);
    return { booking: { ...booking }, created: true };
  }
  async updateStatus(id: string, status: BookingStatus) {
    const booking = this.bookings.find((b) => b.id === id || b.reference === id);
    if (!booking) return null;
    booking.status = status;
    return { ...booking };
  }
}

type Row = {
  id: string; reference: string; service_id: string; customer_name: string;
  phone: string; vehicle_plate: string; vehicle_model: string;
  booking_date: string | Date; time_slot: string; notes: string;
  status: BookingStatus; source: 'seed' | 'customer'; created_at: string | Date;
  consent?: Booking['consent'] | null;
  phone_encrypted?: string | null;
};

function rowToBooking(row: Row): Booking {
  const date = row.booking_date instanceof Date
    ? row.booking_date.toISOString().slice(0, 10) : String(row.booking_date).slice(0, 10);
  const createdAt = row.created_at instanceof Date
    ? row.created_at.toISOString() : new Date(row.created_at).toISOString();
  return {
    id: row.id, reference: row.reference, serviceId: row.service_id,
    customerName: row.customer_name,
    phone: row.phone_encrypted ? decryptField(row.phone_encrypted) : row.phone,
    vehiclePlate: row.vehicle_plate, vehicleModel: row.vehicle_model,
    date, timeSlot: row.time_slot, notes: row.notes, status: row.status,
    source: row.source, createdAt, consent: row.consent ?? undefined,
  };
}

export type Queryable = {
  query(text: string, params?: unknown[]): Promise<{ rows: Row[] }>;
};

/** PostgreSQL repository. Requires db/migrations/001_bookings.sql applied. */
export class PostgresBookingsRepository implements BookingsRepository {
  readonly mode = 'postgresql' as const;
  private db: Queryable;
  constructor(db: Queryable) { this.db = db; }

  async list(filter: BookingFilter = {}) {
    const clauses: string[] = [];
    const params: unknown[] = [];
    if (filter.status) { params.push(filter.status); clauses.push(`status = $${params.length}`); }
    if (filter.date) { params.push(filter.date); clauses.push(`booking_date = $${params.length}`); }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const { rows } = await this.db.query(
      `SELECT * FROM bookings ${where} ORDER BY booking_date, time_slot, created_at LIMIT 1000`,
      params);
    // Free-text search stays in memory over the bounded, filtered set so
    // user input never becomes SQL text (injection-proof by construction).
    return rows.map(rowToBooking).filter((b) => matches(b, { query: filter.query }));
  }
  async get(idOrReference: string) {
    const { rows } = await this.db.query(
      'SELECT * FROM bookings WHERE id = $1 OR reference = $1 LIMIT 1', [idOrReference]);
    return rows[0] ? rowToBooking(rows[0]) : null;
  }
  async create(input: BookingInput, idempotencyKey?: string) {
    if (idempotencyKey) {
      const { rows } = await this.db.query(
        'SELECT * FROM bookings WHERE idempotency_key = $1 LIMIT 1', [idempotencyKey]);
      if (rows[0]) return { booking: rowToBooking(rows[0]), created: false };
    }
    const existing = await this.list({ date: input.date });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const booking = createBooking(input, [
        ...existing,
        ...Array.from({ length: attempt }, () => ({ date: input.date }) as Booking),
      ]);
      try {
        const { rows } = await this.db.query(
          `INSERT INTO bookings (id, reference, service_id, customer_name, phone,
             vehicle_plate, vehicle_model, booking_date, time_slot, notes, status,
             source, idempotency_key, created_at, consent, phone_encrypted, phone_blind_index)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16,$17) RETURNING *`,
          [booking.id, booking.reference, booking.serviceId, booking.customerName,
           encryptField(booking.phone) ? '' : booking.phone,
           booking.vehiclePlate, booking.vehicleModel, booking.date,
           booking.timeSlot, booking.notes, booking.status, booking.source,
           idempotencyKey ?? null, booking.createdAt, JSON.stringify(booking.consent ?? null),
           encryptField(booking.phone), phoneBlindIndex(booking.phone)]);
        return { booking: rowToBooking(rows[0]), created: true };
      } catch (error) {
        const code = (error as { code?: string }).code;
        if (code !== '23505') throw error;
        if (idempotencyKey) {
          const { rows } = await this.db.query(
            'SELECT * FROM bookings WHERE idempotency_key = $1 LIMIT 1', [idempotencyKey]);
          if (rows[0]) return { booking: rowToBooking(rows[0]), created: false };
        }
        // Reference collision: retry with the next sequence number.
      }
    }
    throw new Error('Could not allocate a unique booking reference.');
  }
  async updateStatus(id: string, status: BookingStatus) {
    const { rows } = await this.db.query(
      `UPDATE bookings SET status = $2, updated_at = now()
       WHERE id = $1 OR reference = $1 RETURNING *`, [id, status]);
    return rows[0] ? rowToBooking(rows[0]) : null;
  }
}

let singleton: BookingsRepository | undefined;

/**
 * DATABASE_URL set -> PostgreSQL. Unset -> demo in-memory mode.
 * The pg pool is created lazily so builds/tests never need a live database.
 */
export function getBookingsRepository(): BookingsRepository {
  if (singleton) return singleton;
  const pool = getDbPool();
  if (!pool) {
    singleton = new MemoryBookingsRepository();
    return singleton;
  }
  singleton = new PostgresBookingsRepository(pool as unknown as Queryable);
  return singleton;
}
