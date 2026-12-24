-- Invoice numbering, invoice records, staff role proposal table.
-- Roles owner/manager/receptionist/mechanic are a PROPOSAL to validate.
CREATE TABLE IF NOT EXISTS invoice_sequences(year INTEGER PRIMARY KEY,next_value INTEGER NOT NULL DEFAULT 1 CHECK(next_value>=1));
CREATE TABLE IF NOT EXISTS invoices(
 id TEXT PRIMARY KEY, number TEXT NOT NULL UNIQUE, booking_id TEXT REFERENCES bookings(id),
 job_card_id TEXT REFERENCES job_cards(id), issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 subtotal_lkr INTEGER NOT NULL, discount_lkr INTEGER NOT NULL DEFAULT 0,
 tax_label TEXT NOT NULL DEFAULT 'Tax', tax_rate_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
 tax_lkr INTEGER NOT NULL DEFAULT 0, total_lkr INTEGER NOT NULL,
 paid_lkr INTEGER NOT NULL DEFAULT 0, balance_lkr INTEGER NOT NULL,
 is_tax_invoice BOOLEAN NOT NULL DEFAULT false, snapshot JSONB NOT NULL DEFAULT '{}'::jsonb);
CREATE TABLE IF NOT EXISTS staff_users(
 id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN('owner','manager','receptionist','mechanic')),
 active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS actor_role TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS invoices_booking_idx ON invoices(booking_id);
CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log(created_at DESC);
