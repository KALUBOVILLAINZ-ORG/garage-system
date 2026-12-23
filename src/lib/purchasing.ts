import { applyMovement, type InventoryState } from './inventory.ts';

/** Suppliers, purchase orders and goods-received notes (demo domain).
 * Receiving a GRN is the only path that adds purchased stock, via the
 * append-only movement ledger. Production tables: migration 006. */
export type Supplier = { id: string; name: string; phone: string; email: string; active: boolean };
export type PurchaseLine = { partId: string; quantity: number; unitCostLkr: number; received: number };
export type PurchaseOrder = {
  id: string; reference: string; supplierId: string; status: 'draft' | 'sent' | 'part-received' | 'received' | 'cancelled';
  lines: PurchaseLine[]; createdAt: string;
};
export type GoodsReceivedNote = {
  id: string; reference: string; purchaseOrderId: string;
  lines: { partId: string; quantity: number }[]; receivedAt: string; note: string;
};
export type PurchasingState = { suppliers: Supplier[]; orders: PurchaseOrder[]; grns: GoodsReceivedNote[] };

export function seedPurchasing(): PurchasingState {
  return {
    suppliers: [
      { id: 'sup-demo-parts', name: 'Demo Parts Supplier (demo)', phone: '+94 11 000 0000', email: '', active: true },
      { id: 'sup-demo-oils', name: 'Demo Oils & Filters (demo)', phone: '+94 11 000 0001', email: '', active: true },
    ],
    orders: [], grns: [],
  };
}
const uid = (p: string) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
export function addSupplier(state: PurchasingState, input: Omit<Supplier, 'id' | 'active'>): PurchasingState {
  if (input.name.trim().length < 2) throw new Error('Supplier name is required.');
  if (state.suppliers.some((s) => s.name.toLowerCase() === input.name.trim().toLowerCase())) {
    throw new Error('Supplier already exists.');
  }
  return { ...state, suppliers: [...state.suppliers, { ...input, name: input.name.trim(), id: uid('sup'), active: true }] };
}
export function createPurchaseOrder(
  state: PurchasingState, supplierId: string, lines: Omit<PurchaseLine, 'received'>[],
): { state: PurchasingState; order: PurchaseOrder } {
  const supplier = state.suppliers.find((s) => s.id === supplierId && s.active);
  if (!supplier) throw new Error('Choose an active supplier.');
  if (lines.length === 0) throw new Error('Add at least one purchase line.');
  for (const l of lines) {
    if (!l.partId || !Number.isFinite(l.quantity) || l.quantity <= 0) throw new Error('Purchase quantities must be positive.');
    if (!Number.isInteger(l.unitCostLkr) || l.unitCostLkr < 0) throw new Error('Unit cost must be a whole LKR amount.');
  }
  const order: PurchaseOrder = {
    id: uid('po'), reference: `PO-${String(state.orders.length + 1).padStart(4, '0')}`,
    supplierId, status: 'sent',
    lines: lines.map((l) => ({ ...l, received: 0 })), createdAt: new Date().toISOString(),
  };
  return { state: { ...state, orders: [order, ...state.orders] }, order };
}
export function purchaseOrderTotal(order: PurchaseOrder): number {
  return order.lines.reduce((sum, l) => sum + Math.round(l.quantity * l.unitCostLkr), 0);
}
/** Receive goods against a PO: updates PO status and stock ledger atomically (pure). */
export function receiveGoods(
  purchasing: PurchasingState, inventory: InventoryState,
  orderId: string, received: { partId: string; quantity: number }[], note = '',
): { purchasing: PurchasingState; inventory: InventoryState; grn: GoodsReceivedNote } {
  const order = purchasing.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Purchase order not found.');
  if (order.status === 'received' || order.status === 'cancelled') {
    throw new Error(`Purchase order is already ${order.status}.`);
  }
  if (received.length === 0) throw new Error('Enter at least one received quantity.');
  let nextInventory = inventory;
  const lines = order.lines.map((l) => ({ ...l }));
  for (const r of received) {
    const line = lines.find((l) => l.partId === r.partId);
    if (!line) throw new Error('Received part is not on this purchase order.');
    if (!Number.isFinite(r.quantity) || r.quantity <= 0) throw new Error('Received quantities must be positive.');
    if (line.received + r.quantity > line.quantity) {
      throw new Error(`Cannot receive more than ordered for ${r.partId}.`);
    }
    line.received += r.quantity;
    nextInventory = applyMovement(nextInventory, {
      partId: r.partId, delta: r.quantity, reason: 'received',
      note: `GRN against ${order.reference}${note ? ` · ${note}` : ''}`,
    });
  }
  const complete = lines.every((l) => l.received >= l.quantity);
  const updated: PurchaseOrder = { ...order, lines, status: complete ? 'received' : 'part-received' };
  const grn: GoodsReceivedNote = {
    id: uid('grn'), reference: `GRN-${String(purchasing.grns.length + 1).padStart(4, '0')}`,
    purchaseOrderId: order.id, lines: received, receivedAt: new Date().toISOString(), note,
  };
  return {
    purchasing: {
      ...purchasing,
      orders: purchasing.orders.map((o) => (o.id === order.id ? updated : o)),
      grns: [grn, ...purchasing.grns],
    },
    inventory: nextInventory, grn,
  };
}
export const PURCHASING_KEY = 'garage-demo-purchasing-v1';
export const PURCHASING_EVENT = 'garage-purchasing-changed';
export function loadPurchasing(): PurchasingState {
  try {
    const raw = window.localStorage.getItem(PURCHASING_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PurchasingState;
      if (Array.isArray(parsed.suppliers) && Array.isArray(parsed.orders)) return parsed;
    }
  } catch { /* seed */ }
  const seeded = seedPurchasing(); savePurchasing(seeded); return seeded;
}
export function savePurchasing(state: PurchasingState): void {
  try { window.localStorage.setItem(PURCHASING_KEY, JSON.stringify(state)); } catch { /* private */ }
  window.dispatchEvent(new Event(PURCHASING_EVENT));
}
