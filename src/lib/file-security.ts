/**
 * File/download safety helpers. There is deliberately NO public file
 * upload in this system: the only file surfaces are staff exports
 * (JSON/CSV downloads), a validate-only backup import, and pasted
 * settings JSON. These helpers keep those surfaces safe and define
 * the gate any future upload must pass (allowlist + magic bytes +
 * size cap + stored outside web root + signed expiring download).
 */
export function safeFilename(name: string, fallback = 'download'): string {
  const cleaned = name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/\.{2,}/g, '.')
    .replace(/^[.-]+/, '').slice(0, 120);
  return cleaned || fallback;
}
export function downloadHeaders(filename: string, contentType: string): Record<string, string> {
  return {
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${safeFilename(filename)}"`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, no-store',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  };
}
const MAGIC: Record<string, number[][]> = {
  'image/jpeg': [[0xff, 0xd8, 0xff]],
  'image/png': [[0x89, 0x50, 0x4e, 0x47]],
  'application/pdf': [[0x25, 0x50, 0x44, 0x46]],
};
export type UploadCheck = { ok: true } | { ok: false; error: string };
/** Gate for any future upload: size cap, type allowlist, magic bytes
 * must match the claimed type (blocks renamed webshells/polyglots). */
export function validateUpload(
  bytes: Uint8Array, claimedType: string, maxBytes = 5 * 1024 * 1024,
): UploadCheck {
  if (bytes.length === 0) return { ok: false, error: 'File is empty.' };
  if (bytes.length > maxBytes) return { ok: false, error: 'File is too large.' };
  const signatures = MAGIC[claimedType];
  if (!signatures) return { ok: false, error: `File type ${claimedType} is not allowed.` };
  const matches = signatures.some((sig) => sig.every((b, i) => bytes[i] === b));
  if (!matches) return { ok: false, error: 'File content does not match its type.' };
  return { ok: true };
}
/** Reject prototype-pollution keys and excessive nesting in parsed JSON. */
export function assertSafeJson(value: unknown, depth = 0): void {
  if (depth > 12) throw new Error('JSON is nested too deeply.');
  if (Array.isArray(value)) {
    if (value.length > 10_000) throw new Error('JSON list is too large.');
    for (const item of value) assertSafeJson(item, depth + 1);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
        throw new Error('JSON contains a forbidden key.');
      }
      assertSafeJson(v, depth + 1);
    }
  }
}
export function parseSafeJson(text: string, maxBytes = 1_048_576): unknown {
  if (text.length > maxBytes) throw new Error('JSON payload is too large.');
  const value = JSON.parse(text) as unknown;
  assertSafeJson(value);
  return value;
}
