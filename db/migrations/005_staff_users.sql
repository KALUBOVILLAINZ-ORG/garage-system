-- Staff user accounts depth (migration 004 created staff_users).
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS display_name TEXT NOT NULL DEFAULT '';
ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS staff_users_username_lower_idx
  ON staff_users (lower(username));
-- Passwords stored only as scrypt:<saltHex>:<hashHex> (src/server/auth.ts).
-- Seed the first owner manually with a hashed password; never commit plaintext.
