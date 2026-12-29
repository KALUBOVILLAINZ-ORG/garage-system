import { getDbPool } from './db.ts';
import { hashPassword, verifyPassword, type StaffIdentity } from './auth.ts';
import { isStaffRole, type StaffRole } from '../lib/roles.ts';

/**
 * Staff user accounts. Demo-memory by default (seeded owner, labelled);
 * PostgreSQL staff_users table when DATABASE_URL is set (migration 004+005).
 * Passwords are scrypt hashes only. Live PG mode unverified (KNOWN_ISSUES).
 */
export type StaffUser = {
  id: string; username: string; email: string | null; displayName: string; role: StaffRole;
  active: boolean; demo: boolean; createdAt: string; passwordChangedAt: string | null;
};
type StoredUser = StaffUser & { passwordHash: string };
export type CreateStaffUserInput = { username: string; email?: string; displayName?: string; role: StaffRole; password: string };
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function normalizeIdentifier(v: string): string { return v.trim().toLowerCase(); }

export function validateNewStaffUser(input: Partial<CreateStaffUserInput>): string | null {
  if (!input.username || !/^[a-z0-9][a-z0-9._-]{2,39}$/i.test(input.username.trim())) {
    return 'Username must be 3–40 letters, numbers, dots, dashes or underscores.';
  }
  if (!isStaffRole(input.role)) return 'Choose a valid role.';
  if (!input.password || input.password.length < 12) return 'Password must be at least 12 characters.';
  if (input.password.length > 200) return 'Password is too long.';
  if (input.email && !EMAIL_RE.test(input.email.trim())) return 'Enter a valid email address.';
  if ((input.displayName ?? '').length > 80) return 'Display name is too long.';
  return null;
}
const pub = (u: StoredUser): StaffUser => {
  const { passwordHash: _omit, ...rest } = u; void _omit; return rest;
};
export interface StaffUsersRepository {
  readonly mode: 'demo-memory' | 'postgresql';
  list(): Promise<StaffUser[]>;
  create(input: CreateStaffUserInput): Promise<StaffUser>;
  setActive(id: string, active: boolean): Promise<StaffUser | null>;
  setRole(id: string, role: StaffRole): Promise<StaffUser | null>;
  authenticate(username: string, password: string): Promise<StaffIdentity | null>;
  changePassword(username: string, current: string, next: string): Promise<boolean>;
}
export class MemoryStaffUsersRepository implements StaffUsersRepository {
  readonly mode = 'demo-memory' as const;
  private users: StoredUser[];
  constructor(seedDemo = true) {
    this.users = seedDemo ? [{
      id: 'user-demo-owner', username: 'demo-staff', email: 'demo@kalubovillainz.example', displayName: 'Demo Owner (demo)',
      role: 'owner', active: true, demo: true, createdAt: new Date().toISOString(),
      passwordChangedAt: null, passwordHash: hashPassword('demo-garage-2026', '00112233445566778899aabbccddeeff'),
    }] : [];
  }
  async list() { return this.users.map(pub); }
  async create(input: CreateStaffUserInput) {
    const error = validateNewStaffUser(input); if (error) throw new Error(error);
    const username = input.username.trim().toLowerCase();
    const email = input.email?.trim().toLowerCase() || null;
    if (this.users.some((u) => u.username === username)) throw new Error('Username already exists.');
    if (email && this.users.some((u) => u.email === email)) throw new Error('Email already exists.');
    const user: StoredUser = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, username, email,
      displayName: input.displayName?.trim() || username, role: input.role, active: true,
      demo: true, createdAt: new Date().toISOString(), passwordChangedAt: null,
      passwordHash: hashPassword(input.password),
    };
    this.users.push(user); return pub(user);
  }
  async setActive(id: string, active: boolean) {
    const u = this.users.find((x) => x.id === id); if (!u) return null;
    if (!active && u.role === 'owner' && this.users.filter((x) => x.role === 'owner' && x.active).length <= 1) {
      throw new Error('Cannot deactivate the last active owner.');
    }
    u.active = active; return pub(u);
  }
  async setRole(id: string, role: StaffRole) {
    const u = this.users.find((x) => x.id === id); if (!u) return null;
    if (u.role === 'owner' && role !== 'owner'
      && this.users.filter((x) => x.role === 'owner' && x.active).length <= 1) {
      throw new Error('Cannot demote the last active owner.');
    }
    u.role = role; return pub(u);
  }
  async authenticate(identifier: string, password: string) {
    const id = normalizeIdentifier(identifier);
    const u = this.users.find((x) => x.username === id || x.email === id);
    const ok = verifyPassword(password, u?.passwordHash ?? hashPassword('dummy', 'ffeeddccbbaa99887766554433221100'));
    if (!u || !u.active || !ok) return null;
    return { username: u.username, demo: u.demo, role: u.role, userId: u.id, displayName: u.displayName };
  }
  async changePassword(username: string, current: string, next: string) {
    if (next.length < 12 || next.length > 200) throw new Error('New password must be 12–200 characters.');
    const u = this.users.find((x) => x.username === username.trim().toLowerCase());
    if (!u || !u.active || !verifyPassword(current, u.passwordHash)) return false;
    u.passwordHash = hashPassword(next); u.passwordChangedAt = new Date().toISOString();
    return true;
  }
}
type Q = { query(text: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> };
const rowUser = (r: Record<string, unknown>): StoredUser => ({
  id: String(r.id), username: String(r.username), email: r.email ? String(r.email) : null,
  displayName: String(r.display_name ?? r.username),
  role: isStaffRole(r.role) ? r.role : 'mechanic', active: r.active !== false,
  demo: false, createdAt: new Date(String(r.created_at)).toISOString(),
  passwordChangedAt: r.password_changed_at ? new Date(String(r.password_changed_at)).toISOString() : null,
  passwordHash: String(r.password_hash),
});
export class PostgresStaffUsersRepository implements StaffUsersRepository {
  readonly mode = 'postgresql' as const;
  private db: Q; constructor(db: Q) { this.db = db; }
  async list() {
    const { rows } = await this.db.query('SELECT * FROM staff_users ORDER BY username');
    return rows.map((r) => pub(rowUser(r)));
  }
  async create(input: CreateStaffUserInput) {
    const error = validateNewStaffUser(input); if (error) throw new Error(error);
    const username = input.username.trim().toLowerCase();
    const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      const { rows } = await this.db.query(
        'INSERT INTO staff_users(id,username,email,display_name,password_hash,role) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',
        [id, username, input.email?.trim().toLowerCase() || null, input.displayName?.trim() || username, hashPassword(input.password), input.role]);
      return pub(rowUser(rows[0]));
    } catch { throw new Error('Username/email already exists or staff_users table is missing (run migrations).'); }
  }
  async setActive(id: string, active: boolean) {
    if (!active) {
      const owners = await this.db.query(
        "SELECT COUNT(*)::int AS n FROM staff_users WHERE role='owner' AND active AND id<>$1", [id]);
      const target = await this.db.query('SELECT role FROM staff_users WHERE id=$1', [id]);
      if (target.rows[0]?.role === 'owner' && Number(owners.rows[0].n) === 0) {
        throw new Error('Cannot deactivate the last active owner.');
      }
    }
    const { rows } = await this.db.query(
      'UPDATE staff_users SET active=$2 WHERE id=$1 RETURNING *', [id, active]);
    return rows[0] ? pub(rowUser(rows[0])) : null;
  }
  async setRole(id: string, role: StaffRole) {
    if (role !== 'owner') {
      const owners = await this.db.query(
        "SELECT COUNT(*)::int AS n FROM staff_users WHERE role='owner' AND active AND id<>$1", [id]);
      const target = await this.db.query('SELECT role FROM staff_users WHERE id=$1', [id]);
      if (target.rows[0]?.role === 'owner' && Number(owners.rows[0].n) === 0) {
        throw new Error('Cannot demote the last active owner.');
      }
    }
    const { rows } = await this.db.query(
      'UPDATE staff_users SET role=$2 WHERE id=$1 RETURNING *', [id, role]);
    return rows[0] ? pub(rowUser(rows[0])) : null;
  }
  async authenticate(identifier: string, password: string) {
    try {
      const { rows } = await this.db.query(
        'SELECT * FROM staff_users WHERE lower(username)=lower($1) OR lower(email)=lower($1) LIMIT 1', [identifier.trim()]);
      if (!rows[0]) { verifyPassword(password, hashPassword('dummy', 'ffeeddccbbaa99887766554433221100')); return null; }
      const u = rowUser(rows[0]);
      if (!u.active || !verifyPassword(password, u.passwordHash)) return null;
      return { username: u.username, demo: false, role: u.role, userId: u.id, displayName: u.displayName };
    } catch { return null; }
  }
  async changePassword(username: string, current: string, next: string) {
    if (next.length < 12 || next.length > 200) throw new Error('New password must be 12–200 characters.');
    const identity = await this.authenticate(username, current);
    if (!identity) return false;
    await this.db.query(
      'UPDATE staff_users SET password_hash=$2,password_changed_at=now() WHERE lower(username)=lower($1)',
      [username.trim(), hashPassword(next)]);
    return true;
  }
}
let singleton: StaffUsersRepository | undefined;
export function getStaffUsersRepository(): StaffUsersRepository {
  if (singleton) return singleton;
  const pool = getDbPool();
  if (!pool) { singleton = new MemoryStaffUsersRepository(); return singleton; }
  singleton = new PostgresStaffUsersRepository(pool as unknown as Q);
  return singleton;
}
