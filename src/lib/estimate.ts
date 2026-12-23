import { serviceById, type Booking } from './bookings.ts';

export type EstimateLine = { label: string; amountLkr: number };
export type Estimate = {
  reference: string;
  lines: EstimateLine[];
  subtotalLkr: number;
  totalLkr: number;
  notes: string[];
};

/**
 * Guide estimate from the booked service only. Parts, extra labour and tax
 * are not invented here: they belong on a real job card after inspection.
 */
export function estimateForBooking(booking: Booking): Estimate {
  const service = serviceById(booking.serviceId);
  const lines = service
    ? [{ label: `${service.name} (guide price)`, amountLkr: service.priceLkr }]
    : [];
  const subtotal = lines.reduce((sum, line) => sum + line.amountLkr, 0);
  return {
    reference: booking.reference,
    lines,
    subtotalLkr: subtotal,
    totalLkr: subtotal,
    notes: [
      'Guide estimate only — final invoice is confirmed after inspection.',
      'Parts and additional labour are quoted for approval before work.',
      'Taxes, if applicable, are shown on the final invoice.',
      'Pay at the garage. No online card payment is taken in this demo.',
    ],
  };
}
