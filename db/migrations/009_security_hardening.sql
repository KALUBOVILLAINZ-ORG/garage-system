-- Security hardening: encrypted phone storage, integrity constraints,
-- append-only audit log. Apply after 001-008. Live run unverified.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS phone_encrypted TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS phone_blind_index TEXT;
CREATE INDEX IF NOT EXISTS bookings_phone_blind_idx ON bookings(phone_blind_index);
CREATE INDEX IF NOT EXISTS bookings_reference_idx ON bookings(reference);
CREATE INDEX IF NOT EXISTS bookings_created_idx ON bookings(created_at DESC);
-- Length/range guards so hostile rows cannot be inserted even if app
-- validation is bypassed (defence in depth at the data layer).
ALTER TABLE bookings ADD CONSTRAINT bookings_lengths_chk CHECK (
  char_length(customer_name) <= 120 AND char_length(phone) <= 30
  AND char_length(vehicle_plate) <= 20 AND char_length(notes) <= 500
) NOT VALID;
ALTER TABLE job_lines ADD CONSTRAINT job_lines_qty_chk
  CHECK (quantity > 0 AND quantity <= 999 AND unit_price_lkr <= 100000000) NOT VALID;
ALTER TABLE payments ADD CONSTRAINT payments_amount_chk
  CHECK (amount_lkr > 0 AND amount_lkr <= 100000000) NOT VALID;
ALTER TABLE privacy_rights_requests ADD CONSTRAINT privacy_rights_type_chk
  CHECK (type IN ('access','rectification','erasure','restriction','objection','marketing-opt-out')) NOT VALID;
-- Audit log is append-only: updates/deletes raise, even for the app role.
CREATE OR REPLACE FUNCTION audit_log_immutable() RETURNS trigger AS $$
BEGIN RAISE EXCEPTION 'audit_log is append-only'; END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS audit_log_no_update ON audit_log;
CREATE TRIGGER audit_log_no_update BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_log_immutable();
-- Session revocation + approval-link single-use records (production shape).
CREATE TABLE IF NOT EXISTS revoked_sessions (
  jti TEXT PRIMARY KEY, username TEXT NOT NULL,
  revoked_at TIMESTAMPTZ NOT NULL DEFAULT now(), expires_at TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS consumed_approval_tokens (
  jti TEXT PRIMARY KEY, booking_id TEXT NOT NULL,
  consumed_at TIMESTAMPTZ NOT NULL DEFAULT now());
