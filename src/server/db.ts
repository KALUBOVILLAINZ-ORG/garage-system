/**
 * Single shared PostgreSQL pool with hardened defaults.
 * - Bounded connections/timeouts so a flood cannot exhaust the database.
 * - statement_timeout caps runaway queries server-side.
 * - TLS when DATABASE_SSL=require (or sslmode=require in the URL);
 *   certificate verification stays ON unless explicitly disabled for a
 *   private network with DATABASE_SSL_NO_VERIFY=1 (documented risk).
 * The app must connect as the least-privilege garage_app role
 * (db/init/zz-app-role.sh), never as the database owner/superuser.
 */
type PoolLike = { query(text: string, params?: unknown[]): Promise<{ rows: never[] }> };
let pool: PoolLike | undefined;

export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string | null {
  return env.DATABASE_URL?.trim() ? env.DATABASE_URL : null;
}

export function poolConfig(env: NodeJS.ProcessEnv = process.env) {
  const url = databaseUrl(env) ?? '';
  const sslRequired = env.DATABASE_SSL === 'require' || /sslmode=(require|verify-ca|verify-full)/.test(url);
  return {
    connectionString: url,
    max: Math.min(20, Math.max(1, Number(env.DATABASE_POOL_MAX ?? 10) || 10)),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    query_timeout: 15_000,
    application_name: 'garage-system',
    ssl: sslRequired
      ? { rejectUnauthorized: env.DATABASE_SSL_NO_VERIFY !== '1' }
      : undefined,
  };
}

export function getDbPool(): PoolLike | null {
  if (!databaseUrl()) return null;
  if (pool) return pool;
  // Lazy require keeps pg out of demo-mode startup paths.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pool } = require('pg') as typeof import('pg');
  pool = new Pool(poolConfig()) as unknown as PoolLike;
  return pool;
}
