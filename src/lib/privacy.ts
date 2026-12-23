/**
 * Privacy domain aligned to Sri Lanka's Personal Data Protection Act
 * No. 9 of 2022 (as amended). This is an engineering implementation of
 * commonly required controls, not legal advice: a qualified Sri Lankan
 * lawyer must review the notice, retention schedule and processes
 * before a real deployment. See docs/PRIVACY.md.
 */

export const PRIVACY_NOTICE_VERSION = '2026-12-24-customer-v2';
export const STAFF_PRIVACY_VERSION = '2026-12-24-staff-v1';

export type ConsentRecord = {
  /** Explicit consent to processing needed to handle the booking. */
  privacyAcceptedAt: string;
  privacyVersion: string;
  purpose: 'booking';
  /** Separate, optional direct-marketing consent. Default: false. */
  marketingOptIn: boolean;
  marketingConsentAt: string | null;
};

export function makeConsent(
  marketingOptIn: boolean,
  now = new Date(),
): ConsentRecord {
  return {
    privacyAcceptedAt: now.toISOString(),
    privacyVersion: PRIVACY_NOTICE_VERSION,
    purpose: 'booking',
    marketingOptIn,
    marketingConsentAt: marketingOptIn ? now.toISOString() : null,
  };
}

export type RightsRequestType =
  | 'access'
  | 'rectification'
  | 'erasure'
  | 'restriction'
  | 'objection'
  | 'marketing-opt-out';

export const RIGHTS_LABELS: Record<RightsRequestType, string> = {
  access: 'Access / export my data',
  rectification: 'Correct my data',
  erasure: 'Erase my data',
  restriction: 'Restrict processing',
  objection: 'Object to processing',
  'marketing-opt-out': 'Stop marketing messages',
};

export type RightsRequest = {
  id: string;
  type: RightsRequestType;
  /** Booking reference the verified customer used. No phone is stored. */
  reference: string;
  note: string;
  status: 'queued' | 'in-review' | 'completed' | 'refused-with-reason';
  createdAt: string;
  completedAt: string | null;
  staffNote: string;
};

export function isRightsType(v: unknown): v is RightsRequestType {
  return typeof v === 'string' && v in RIGHTS_LABELS;
}

export function makeRightsRequest(
  type: RightsRequestType,
  reference: string,
  note: string,
  now = new Date(),
): RightsRequest {
  return {
    id: `rights-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    reference,
    note: note.trim().slice(0, 500),
    status: 'queued',
    createdAt: now.toISOString(),
    completedAt: null,
    staffNote: '',
  };
}

/** Mask a phone for roles that do not need the full number. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '•••';
  return `••• ••• ${digits.slice(-3)}`;
}

/** Mask a name to initials for low-need roles. */
export function maskName(name: string): string {
  return name.trim().split(/\s+/).filter(Boolean)
    .map((part) => `${part[0].toUpperCase()}.`).join(' ') || 'Customer';
}

export const RETENTION_PROPOSAL = [
  { data: 'Booking and job-card records', period: '6 years after completion (tax/accounting proposal — confirm with accountant)' },
  { data: 'Invoices and payment records', period: '6 years (proposal — confirm statutory period)' },
  { data: 'Marketing consent', period: 'Until withdrawn; proof of consent kept while marketing continues' },
  { data: 'Notification outbox', period: '12 months' },
  { data: 'Audit log', period: '24 months' },
  { data: 'Rights requests', period: '24 months after completion' },
  { data: 'Browser local storage (demo)', period: 'Until cleared by the user in their browser' },
] as const;
