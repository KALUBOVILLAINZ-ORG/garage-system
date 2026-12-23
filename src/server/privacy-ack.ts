import {
  STAFF_PRIVACY_AGREEMENT_VERSION, staffAckIsCurrent,
  type StaffPrivacyAck,
} from '../lib/privacy-agreements.ts';

/**
 * Staff Privacy Agreement acknowledgement store. Keyed by username so
 * demo, environment-configured and staff_users accounts are all covered.
 * Demo-memory by default; PostgreSQL table
 * staff_privacy_acknowledgements when DATABASE_URL is set
 * (migration 008). Live PostgreSQL mode is unverified (KNOWN_ISSUES).
 */
export interface PrivacyAckRepository {
  readonly mode: 'demo-memory' | 'postgresql';
  get(username: string): Promise<StaffPrivacyAck | null>;
  record(username: string, version: string): Promise<StaffPrivacyAck>;
}

export class MemoryPrivacyAckRepository implements PrivacyAckRepository {
  readonly mode = 'demo-memory' as const;
  private acks = new Map<string, StaffPrivacyAck>();
  async get(username: string) {
    return this.acks.get(username.trim().toLowerCase()) ?? null;
  }
  async record(username: string, version: string) {
    const ack: StaffPrivacyAck = {
      username: username.trim().toLowerCase(),
      version,
      acknowledgedAt: new Date().toISOString(),
    };
    this.acks.set(ack.username, ack);
    return ack;
  }
}

type Q = { query(text: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }> };

export class PostgresPrivacyAckRepository implements PrivacyAckRepository {
  readonly mode = 'postgresql' as const;
  private db: Q;
  constructor(db: Q) { this.db = db; }
  async get(username: string) {
    const { rows } = await this.db.query(
      'SELECT username, agreement_version, acknowledged_at FROM staff_privacy_acknowledgements WHERE lower(username)=lower($1) LIMIT 1',
      [username.trim()],
    );
    if (!rows[0]) return null;
    return {
      username: String(rows[0].username),
      version: String(rows[0].agreement_version),
      acknowledgedAt: new Date(String(rows[0].acknowledged_at)).toISOString(),
    };
  }
  async record(username: string, version: string) {
    const { rows } = await this.db.query(
      `INSERT INTO staff_privacy_acknowledgements(username, agreement_version, acknowledged_at)
       VALUES($1,$2,now())
       ON CONFLICT(username) DO UPDATE SET agreement_version=EXCLUDED.agreement_version, acknowledged_at=now()
       RETURNING username, agreement_version, acknowledged_at`,
      [username.trim().toLowerCase(), version],
    );
    return {
      username: String(rows[0].username),
      version: String(rows[0].agreement_version),
      acknowledgedAt: new Date(String(rows[0].acknowledged_at)).toISOString(),
    };
  }
}

let singleton: PrivacyAckRepository | undefined;
export function getPrivacyAckRepository(): PrivacyAckRepository {
  if (singleton) return singleton;
  const url = process.env.DATABASE_URL;
  if (!url) { singleton = new MemoryPrivacyAckRepository(); return singleton; }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pool } = require('pg') as typeof import('pg');
  singleton = new PostgresPrivacyAckRepository(
    new Pool({ connectionString: url }) as unknown as Q,
  );
  return singleton;
}

export async function staffPrivacyAckStatus(username: string) {
  const ack = await getPrivacyAckRepository().get(username);
  return {
    version: STAFF_PRIVACY_AGREEMENT_VERSION,
    ack,
    required: !staffAckIsCurrent(ack),
  };
}
