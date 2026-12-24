-- Suppliers, purchase orders, GRN and estimate approval tokens.
CREATE TABLE IF NOT EXISTS suppliers(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '',
 email TEXT NOT NULL DEFAULT '', active BOOLEAN NOT NULL DEFAULT true,
 created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS purchase_orders(
 id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE,
 supplier_id TEXT NOT NULL REFERENCES suppliers(id),
 status TEXT NOT NULL DEFAULT 'sent'
   CHECK(status IN('draft','sent','part-received','received','cancelled')),
 created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS purchase_order_lines(
 id TEXT PRIMARY KEY, purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id),
 part_id TEXT NOT NULL REFERENCES parts(id), quantity NUMERIC NOT NULL CHECK(quantity>0),
 unit_cost_lkr INTEGER NOT NULL CHECK(unit_cost_lkr>=0),
 received NUMERIC NOT NULL DEFAULT 0 CHECK(received>=0));
CREATE TABLE IF NOT EXISTS goods_received_notes(
 id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE,
 purchase_order_id TEXT NOT NULL REFERENCES purchase_orders(id),
 note TEXT NOT NULL DEFAULT '', received_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS goods_received_lines(
 id TEXT PRIMARY KEY, grn_id TEXT NOT NULL REFERENCES goods_received_notes(id),
 part_id TEXT NOT NULL REFERENCES parts(id), quantity NUMERIC NOT NULL CHECK(quantity>0));
-- Approval links are HMAC-signed expiring tokens (no token stored); this
-- table records decisions for audit when PostgreSQL mode is live.
CREATE TABLE IF NOT EXISTS estimate_approvals(
 id TEXT PRIMARY KEY, booking_id TEXT REFERENCES bookings(id),
 decision TEXT NOT NULL CHECK(decision IN('approved','declined')),
 total_lkr INTEGER NOT NULL, decided_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS purchase_orders_supplier_idx ON purchase_orders(supplier_id);
