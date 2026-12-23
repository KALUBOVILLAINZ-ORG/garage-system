-- Customers/vehicles, notification outbox, ops documents (job cards/inventory/settings JSONB bridge).
-- Normalized job/inventory tables are in 002; ops_documents is the API sync bridge until row-level repos replace it.
CREATE TABLE IF NOT EXISTS customers(id TEXT PRIMARY KEY,name TEXT NOT NULL,phone TEXT NOT NULL UNIQUE,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS vehicles(id TEXT PRIMARY KEY,customer_id TEXT REFERENCES customers(id),plate TEXT NOT NULL UNIQUE,model TEXT NOT NULL DEFAULT '',created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS notification_outbox(id TEXT PRIMARY KEY,booking_id TEXT REFERENCES bookings(id),reference TEXT NOT NULL,channel TEXT NOT NULL CHECK(channel IN('whatsapp','sms','email')),recipient TEXT NOT NULL,template TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN('queued','sent','failed')),dedupe_key TEXT NOT NULL UNIQUE,created_at TIMESTAMPTZ NOT NULL DEFAULT now(),sent_at TIMESTAMPTZ);
CREATE TABLE IF NOT EXISTS ops_documents(key TEXT PRIMARY KEY,value JSONB NOT NULL,updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS outbox_status_idx ON notification_outbox(status,created_at);
CREATE INDEX IF NOT EXISTS vehicles_plate_idx ON vehicles(plate);
