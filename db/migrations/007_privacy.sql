-- Privacy (Sri Lanka PDPA) support: consent proof on bookings and
-- data-subject rights requests. No phone is stored on rights requests;
-- the booking reference links back to the verified record.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS consent JSONB;
CREATE TABLE IF NOT EXISTS privacy_rights_requests (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  reference TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued',
  staff_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS privacy_rights_status_idx
  ON privacy_rights_requests (status, created_at DESC);
