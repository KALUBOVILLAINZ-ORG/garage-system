-- Staff Privacy Agreement acknowledgement proof, keyed by username so
-- demo, environment-configured and staff_users accounts are covered.
CREATE TABLE IF NOT EXISTS staff_privacy_acknowledgements (
  username TEXT PRIMARY KEY,
  agreement_version TEXT NOT NULL,
  acknowledged_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
