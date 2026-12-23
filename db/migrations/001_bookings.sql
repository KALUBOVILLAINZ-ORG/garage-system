-- Garage system initial schema (PostgreSQL).
-- Applied automatically on first Docker Compose database initialisation,
-- or manually: psql "$DATABASE_URL" -f db/migrations/001_bookings.sql
CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  service_id TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle_plate TEXT NOT NULL,
  vehicle_model TEXT NOT NULL DEFAULT '',
  booking_date DATE NOT NULL,
  time_slot TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN (
    'requested','confirmed','checked-in','in-progress',
    'quality-check','ready','completed','cancelled'
  )),
  source TEXT NOT NULL DEFAULT 'customer' CHECK (source IN ('seed','customer')),
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bookings_date_slot_idx ON bookings (booking_date, time_slot);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON bookings (status);
CREATE INDEX IF NOT EXISTS bookings_plate_idx ON bookings (vehicle_plate);
