import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

/**
 * Optional field-level encryption for sensitive columns (customer phone).
 * AES-256-GCM with a random IV per value; key from DATA_ENCRYPTION_KEY
 * (32 bytes, hex or base64). A separate HMAC blind index allows exact
 * lookup by phone without decrypting or storing the plaintext.
 * Without the key configured, values stay plaintext (legacy/demo) and
 * the deployment must rely on disk/volume encryption — see SECURITY.md.
 * Key loss = data loss: back the key up separately from the database.
 */
function key(env: NodeJS.ProcessEnv): Buffer | null {
  const raw = env.DATA_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  const buf = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, 'hex') : Buffer.from(raw, 'base64');
  if (buf.length !== 32) throw new Error('DATA_ENCRYPTION_KEY must decode to 32 bytes.');
  return buf;
}
export function fieldEncryptionEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return key(env) !== null;
}
export function encryptField(plaintext: string, env: NodeJS.ProcessEnv = process.env): string | null {
  const k = key(env);
  if (!k) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', k, iv);
  const data = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'),
    data.toString('base64url')].join('.');
}
export function decryptField(stored: string, env: NodeJS.ProcessEnv = process.env): string {
  const k = key(env);
  if (!k) throw new Error('DATA_ENCRYPTION_KEY is required to read encrypted fields.');
  const [version, iv, tag, data] = stored.split('.');
  if (version !== 'v1' || !iv || !tag || !data) throw new Error('Unknown encrypted field format.');
  const decipher = createDecipheriv('aes-256-gcm', k, Buffer.from(iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(data, 'base64url')), decipher.final(),
  ]).toString('utf8');
}
/** Deterministic HMAC index for exact-match lookup of an encrypted phone. */
export function phoneBlindIndex(phone: string, env: NodeJS.ProcessEnv = process.env): string | null {
  const k = key(env);
  if (!k) return null;
  const digits = phone.replace(/\D/g, '').replace(/^94/, '0');
  return createHmac('sha256', k).update(`phone:${digits}`).digest('hex');
}
