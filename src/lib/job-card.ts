import { garage } from '../config/garage.ts';
import type { Booking } from './bookings.ts';

/**
 * Job-card domain: labour/parts lines, estimate approval, invoice totals
 * and payment recording. Pure and storage-agnostic; the browser demo store
 * below is not production storage. Money is integer LKR (no cents in demo).
 */
export type JobLineKind = 'service' | 'labour' | 'part' | 'other';
export type JobLine = {
  id: string;
  kind: JobLineKind;
  description: string;
  quantity: number;
  unitPriceLkr: number;
  partId?: string;
};
export type ApprovalState = 'draft' | 'sent' | 'approved' | 'declined';
export type PaymentMethod = 'cash' | 'bank-transfer' | 'card-at-garage';
export type Payment = {
  id: string;
  method: PaymentMethod;
  amountLkr: number;
  note: string;
  recordedAt: string;
};
export type JobCard = {
  bookingId: string;
  lines: JobLine[];
  approval: ApprovalState;
  discountLkr: number;
  payments: Payment[];
  updatedAt: string;
};

export function emptyJobCard(booking: Booking): JobCard {
  const service = garage.services.find((s) => s.id === booking.serviceId);
  return {
    bookingId: booking.id,
    lines: service
      ? [{
          id: `line-service-${booking.id}`,
          kind: 'service',
          description: `${service.name} (guide price)`,
          quantity: 1,
          unitPriceLkr: service.priceLkr,
        }]
      : [],
    approval: 'draft',
    discountLkr: 0,
    payments: [],
    updatedAt: new Date().toISOString(),
  };
}

export function validateJobLine(line: Omit<JobLine, 'id'>): string | null {
  if (line.description.trim().length < 2) return 'Describe the line item.';
  if (line.description.length > 160) return 'Keep the description under 160 characters.';
  if (!Number.isFinite(line.quantity) || line.quantity <= 0 || line.quantity > 999) {
    return 'Quantity must be between 0 and 999.';
  }
  if (!Number.isInteger(line.unitPriceLkr) || line.unitPriceLkr < 0 || line.unitPriceLkr > 100_000_000) {
    return 'Unit price must be a whole LKR amount.';
  }
  return null;
}

export function addJobLine(card: JobCard, line: Omit<JobLine, 'id'>): JobCard {
  const error = validateJobLine(line);
  if (error) throw new Error(error);
  return touch({
    ...card,
    // Editing lines after approval returns the estimate to draft: the
    // customer approved a specific total, not a blank cheque.
    approval: card.approval === 'approved' ? 'draft' : card.approval,
    lines: [...card.lines, { ...line, id: uid('line') }],
  });
}

export function removeJobLine(card: JobCard, lineId: string): JobCard {
  return touch({
    ...card,
    approval: card.approval === 'approved' ? 'draft' : card.approval,
    lines: card.lines.filter((l) => l.id !== lineId),
  });
}

export function setApproval(card: JobCard, next: ApprovalState): JobCard {
  const allowed: Record<ApprovalState, ApprovalState[]> = {
    draft: ['sent'],
    sent: ['approved', 'declined', 'draft'],
    approved: ['draft'],
    declined: ['draft', 'sent'],
  };
  if (!allowed[card.approval].includes(next)) {
    throw new Error(`Estimate cannot move from ${card.approval} to ${next}.`);
  }
  if (next === 'sent' && card.lines.length === 0) {
    throw new Error('Add at least one line before sending the estimate.');
  }
  return touch({ ...card, approval: next });
}

export type JobTotals = {
  subtotalLkr: number;
  discountLkr: number;
  taxLabel: string;
  taxRatePercent: number;
  taxLkr: number;
  totalLkr: number;
  paidLkr: number;
  balanceLkr: number;
};

export function jobTotals(
  card: JobCard,
  tax: { label: string; ratePercent: number } = garage.tax,
): JobTotals {
  const subtotal = card.lines.reduce(
    (sum, l) => sum + Math.round(l.quantity * l.unitPriceLkr), 0);
  const discount = Math.min(Math.max(0, card.discountLkr), subtotal);
  const taxable = subtotal - discount;
  const taxLkr = Math.round((taxable * tax.ratePercent) / 100);
  const total = taxable + taxLkr;
  const paid = card.payments.reduce((sum, p) => sum + p.amountLkr, 0);
  return {
    subtotalLkr: subtotal,
    discountLkr: discount,
    taxLabel: tax.label,
    taxRatePercent: tax.ratePercent,
    taxLkr,
    totalLkr: total,
    paidLkr: paid,
    balanceLkr: total - paid,
  };
}

export function recordPayment(
  card: JobCard,
  payment: Omit<Payment, 'id' | 'recordedAt'>,
): JobCard {
  if (!['cash', 'bank-transfer', 'card-at-garage'].includes(payment.method)) {
    throw new Error('Choose a payment method.');
  }
  if (!Number.isInteger(payment.amountLkr) || payment.amountLkr <= 0) {
    throw new Error('Payment must be a positive whole LKR amount.');
  }
  if (payment.note.length > 200) throw new Error('Keep the note under 200 characters.');
  const { balanceLkr } = jobTotals(card);
  if (payment.amountLkr > balanceLkr) {
    throw new Error('Payment exceeds the outstanding balance.');
  }
  return touch({
    ...card,
    payments: [...card.payments, { ...payment, id: uid('pay'), recordedAt: new Date().toISOString() }],
  });
}

function touch(card: JobCard): JobCard {
  return { ...card, updatedAt: new Date().toISOString() };
}
function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/* Browser demo store (not production storage). */
export const JOB_CARDS_KEY = 'garage-demo-job-cards-v1';
export const JOB_CARDS_EVENT = 'garage-job-cards-changed';

export function loadJobCards(): Record<string, JobCard> {
  try {
    const raw = window.localStorage.getItem(JOB_CARDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, JobCard>;
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch { /* fall through */ }
  return {};
}

export function saveJobCard(card: JobCard): void {
  try {
    const all = loadJobCards();
    all[card.bookingId] = card;
    window.localStorage.setItem(JOB_CARDS_KEY, JSON.stringify(all));
  } catch { /* private mode */ }
  window.dispatchEvent(new Event(JOB_CARDS_EVENT));
  void import('./ops-sync.ts').then(m=>m.syncOps({jobCards:loadJobCards()})).catch(()=>{});
}

export function jobCardFor(booking: Booking): JobCard {
  return loadJobCards()[booking.id] ?? emptyJobCard(booking);
}
