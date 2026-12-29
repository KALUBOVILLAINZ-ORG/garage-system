-- Staff sign-in by email or username; support issue inbox.
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS email TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS staff_users_email_lower_idx
  ON staff_users (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS support_requests (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  reference TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  staff_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_requests_status_idx
  ON support_requests (status, created_at DESC);
