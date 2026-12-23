import type { Booking } from './bookings.ts';
import type { ReportSummary } from './reports.ts';

/** CSV generation with formula-injection guard for spreadsheet safety. */
export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
export function bookingsCsv(bookings: Booking[]): string {
  return toCsv(
    ['reference', 'date', 'time_slot', 'service_id', 'customer', 'phone', 'vehicle_plate', 'vehicle_model', 'status'],
    bookings.map((b) => [b.reference, b.date, b.timeSlot, b.serviceId, b.customerName, b.phone, b.vehiclePlate, b.vehicleModel, b.status]),
  );
}
export function reportCsv(report: ReportSummary): string {
  const summary = toCsv(['metric', 'value'], [
    ['date', report.date], ['bookings_today', report.bookingsToday],
    ['sales_today_lkr', report.dailySalesLkr], ['collected_lkr', report.collectedLkr],
    ['pending_payments_lkr', report.pendingPaymentsLkr], ['pending_jobs', report.pendingJobs],
  ]);
  const days = toCsv(['date', 'bookings', 'sales_lkr'],
    report.last7Days.map((d) => [d.date, d.bookings, d.salesLkr]));
  const mix = toCsv(['service_id', 'count', 'revenue_lkr'],
    report.serviceMix.map((m) => [m.serviceId, m.count, m.revenueLkr]));
  return `${summary}\r\n${days}\r\n${mix}`;
}
export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
