import assert from 'node:assert/strict';
import test from 'node:test';
import { seedInventory } from './inventory.ts';
import {
  addSupplier, createPurchaseOrder, purchaseOrderTotal, receiveGoods, seedPurchasing,
} from './purchasing.ts';
import { bookingsCsv, csvCell, reportCsv } from './csv.ts';
import { t } from './i18n.ts';
import { validateExport } from './export.ts';
import { createApprovalToken, verifyApprovalToken } from '../server/approval-link.ts';

test('PO + GRN receiving adds stock via ledger and blocks over-receipt', () => {
  let purchasing = seedPurchasing();
  purchasing = addSupplier(purchasing, { name: 'Acme Parts', phone: '', email: '' });
  const supplier = purchasing.suppliers.at(-1)!;
  const made = createPurchaseOrder(purchasing, supplier.id, [
    { partId: 'part-air-filter', quantity: 10, unitCostLkr: 1900 },
  ]);
  purchasing = made.state;
  assert.equal(purchaseOrderTotal(made.order), 19000);
  const before = seedInventory();
  const stockBefore = before.parts.find((p) => p.id === 'part-air-filter')!.stock;
  const received = receiveGoods(purchasing, before, made.order.id,
    [{ partId: 'part-air-filter', quantity: 4 }]);
  assert.equal(received.purchasing.orders[0].status, 'part-received');
  assert.equal(received.inventory.parts.find((p) => p.id === 'part-air-filter')!.stock, stockBefore + 4);
  assert.match(received.grn.reference, /^GRN-/);
  assert.throws(() => receiveGoods(received.purchasing, received.inventory, made.order.id,
    [{ partId: 'part-air-filter', quantity: 7 }]), /more than ordered/);
  const done = receiveGoods(received.purchasing, received.inventory, made.order.id,
    [{ partId: 'part-air-filter', quantity: 6 }]);
  assert.equal(done.purchasing.orders[0].status, 'received');
});

test('approval token binds total and expires; tampering denied', () => {
  const env = { NODE_ENV: 'test' } as NodeJS.ProcessEnv;
  const token = createApprovalToken('booking-1', 18500, env, 1000);
  const payload = verifyApprovalToken(token, env, 1001);
  assert.equal(payload?.bookingId, 'booking-1');
  assert.equal(payload?.totalLkr, 18500);
  assert.equal(payload?.exp, 1000 + 7 * 24 * 3600);
  assert.ok(payload?.jti);
  assert.equal(verifyApprovalToken(`${token}x`, env, 1001), null);
  assert.equal(verifyApprovalToken(token, env, 1000 + 8 * 24 * 3600), null);
});

test('CSV escapes quotes and formula injection; i18n falls back safely', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)");
  assert.equal(csvCell('a"b'), '"a""b"');
  assert.match(bookingsCsv([]), /reference,date/);
  assert.match(reportCsv({
    date: '2026-12-23', bookingsToday: 1, dailySalesLkr: 100, collectedLkr: 0,
    pendingPaymentsLkr: 100, pendingJobs: 1, statusCounts: {}, serviceMix: [],
    last7Days: [{ date: '2026-12-23', bookings: 1, salesLkr: 100 }],
  }), /sales_today_lkr,100/);
  assert.equal(t('si', 'approveEstimate'), 'ඇස්තමේන්තුව අනුමත කරන්න');
  assert.equal(t('en', 'approveEstimate'), 'Approve estimate');
});

test('backup import validation rejects malformed payloads deeply', () => {
  assert.equal(validateExport(null).ok, false);
  assert.equal(validateExport({ format: 'garage-system-export', version: 2, bookings: [] }).ok, false);
  assert.equal(validateExport({
    format: 'garage-system-export', version: 1, exportedAt: 'x', dataMode: 'demo-memory',
    bookings: [{ id: 1 }], ops: {},
  }).ok, false);
  assert.equal(validateExport({
    format: 'garage-system-export', version: 1, exportedAt: new Date().toISOString(),
    dataMode: 'demo-memory', bookings: [], ops: { jobCards: {}, inventory: { parts: [], movements: [] } },
  }).ok, true);
});
