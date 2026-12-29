import { garage, type GarageConfig } from '../config/garage.ts';

/**
 * Demo settings overrides: edited in /staff/settings, persisted in the
 * browser, exportable/importable as JSON. Production settings belong in
 * the database behind staff auth; this preview proves the shape.
 */
export type GarageSettings = GarageConfig;

export function defaultSettings(): GarageSettings {
  return structuredClone(garage) as GarageSettings;
}

export function validateSettings(value: unknown): { ok: true; settings: GarageSettings } | { ok: false; error: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ok: false, error: 'Settings must be a JSON object.' };
  }
  const s = value as Record<string, unknown>;
  for (const field of ['name', 'tagline', 'phone', 'address', 'currency', 'brandColor', 'openingHours']) {
    if (typeof s[field] !== 'string' || !(s[field] as string).trim()) {
      return { ok: false, error: `Field "${field}" must be a non-empty string.` };
    }
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(s.brandColor as string)) {
    return { ok: false, error: 'brandColor must be a #rrggbb colour.' };
  }
  const booking = s.booking as Record<string, unknown> | undefined;
  if (!booking || !Array.isArray(booking.timeSlots) || booking.timeSlots.length === 0
    || booking.timeSlots.some((t) => typeof t !== 'string')) {
    return { ok: false, error: 'booking.timeSlots must be a non-empty list.' };
  }
  if (typeof booking.capacityPerSlot !== 'number' || booking.capacityPerSlot < 1 || booking.capacityPerSlot > 50) {
    return { ok: false, error: 'booking.capacityPerSlot must be 1–50.' };
  }
  if (!Array.isArray(booking.closedWeekdays)
    || booking.closedWeekdays.some((d) => typeof d !== 'number' || d < 0 || d > 6)) {
    return { ok: false, error: 'booking.closedWeekdays must contain weekday numbers 0–6.' };
  }
  const tax = s.tax as Record<string, unknown> | undefined;
  if (!tax || typeof tax.label !== 'string'
    || typeof tax.ratePercent !== 'number' || tax.ratePercent < 0 || tax.ratePercent > 100) {
    return { ok: false, error: 'tax.label and tax.ratePercent (0–100) are required.' };
  }
  if (!Array.isArray(s.services) || s.services.length === 0) {
    return { ok: false, error: 'services must be a non-empty list.' };
  }
  for (const svc of s.services as Record<string, unknown>[]) {
    if (typeof svc.id !== 'string' || typeof svc.name !== 'string'
      || typeof svc.priceLkr !== 'number' || svc.priceLkr < 0
      || typeof svc.durationMinutes !== 'number' || svc.durationMinutes <= 0
      || typeof svc.bookableOnline !== 'boolean') {
      return { ok: false, error: 'Each service needs id, name, priceLkr, durationMinutes and bookableOnline.' };
    }
  }
  return { ok: true, settings: value as GarageSettings };
}

export const SETTINGS_KEY = 'garage-demo-settings-v1';

/** Demo preset names used before the KV Auto Care header brand. Stored
 * settings carrying one of these are migrated; a genuine custom garage
 * name chosen in Settings is preserved. */
const LEGACY_DEMO_NAMES = new Set(['Apex Auto Care', 'Kalubovillainz']);

export function migrateSettings(settings: GarageSettings): GarageSettings {
  if (!LEGACY_DEMO_NAMES.has(settings.name.trim())) return settings;
  return { ...settings, name: garage.name, companyName: garage.companyName };
}
export const SETTINGS_EVENT = 'garage-settings-changed';

export function loadSettings(): GarageSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const result = validateSettings(JSON.parse(raw));
      if (result.ok) return migrateSettings(result.settings);
    }
  } catch { /* fall through */ }
  return defaultSettings();
}

export function saveSettings(settings: GarageSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch { /* private mode */ }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
  void import('./ops-sync.ts').then(m=>m.syncOps({settings})).catch(()=>{});
}
