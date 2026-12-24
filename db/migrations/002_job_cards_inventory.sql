-- Garage system production-foundation schema (PostgreSQL).
-- Job cards, lines, payments, inventory ledger, settings and audit log.
-- The demo UI still uses browser storage for job cards/inventory/settings;
-- this migration is the production shape those domains map onto.
-- Apply manually: psql "$DATABASE_URL" -f db/migrations/002_job_cards_inventory.sql
CREATE TABLE IF NOT EXISTS job_cards (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
  approval TEXT NOT NULL DEFAULT 'draft'
    CHECK (approval IN ('draft','sent','approved','declined')),
  discount_lkr INTEGER NOT NULL DEFAULT 0 CHECK (discount_lkr >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS job_lines (
  id TEXT PRIMARY KEY,
  job_card_id TEXT NOT NULL REFERENCES job_cards(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('service','labour','part','other')),
  description TEXT NOT NULL,
  quantity NUMERIC(10,2) NOT NULL CHECK (quantity > 0),
  unit_price_lkr INTEGER NOT NULL CHECK (unit_price_lkr >= 0),
  part_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  job_card_id TEXT NOT NULL REFERENCES job_cards(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('cash','bank-transfer','card-at-garage')),
  amount_lkr INTEGER NOT NULL CHECK (amount_lkr > 0),
  note TEXT NOT NULL DEFAULT '',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS parts (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'pcs',
  cost_lkr INTEGER NOT NULL DEFAULT 0 CHECK (cost_lkr >= 0),
  price_lkr INTEGER NOT NULL DEFAULT 0 CHECK (price_lkr >= 0),
  reorder_at INTEGER NOT NULL DEFAULT 0 CHECK (reorder_at >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Append-only stock ledger: stock level is SUM(delta), never edited in place.
CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  part_id TEXT NOT NULL REFERENCES parts(id),
  delta NUMERIC(10,2) NOT NULL CHECK (delta <> 0),
  reason TEXT NOT NULL CHECK (reason IN
    ('opening','received','issued-to-job','returned-from-job','adjustment')),
  booking_id TEXT REFERENCES bookings(id),
  note TEXT NOT NULL DEFAULT '',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS garage_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  settings JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS job_lines_card_idx ON job_lines (job_card_id);
CREATE INDEX IF NOT EXISTS payments_card_idx ON payments (job_card_id);
CREATE INDEX IF NOT EXISTS stock_movements_part_idx ON stock_movements (part_id, recorded_at);
CREATE INDEX IF NOT EXISTS audit_log_entity_idx ON audit_log (entity, entity_id, created_at);
