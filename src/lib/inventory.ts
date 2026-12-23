/**
 * Inventory-lite domain (demo): parts catalogue, stock movements tied to
 * job lines, reorder flags. Pure functions; browser store is demo only.
 * Production belongs in PostgreSQL with an append-only movement ledger.
 */
export type Part = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  costLkr: number;
  priceLkr: number;
  stock: number;
  reorderAt: number;
};
export type StockMovement = {
  id: string;
  partId: string;
  delta: number;
  reason: 'opening' | 'received' | 'issued-to-job' | 'returned-from-job' | 'adjustment';
  bookingId?: string;
  note: string;
  recordedAt: string;
};
export type InventoryState = { parts: Part[]; movements: StockMovement[] };

export function seedInventory(): InventoryState {
  const parts: Part[] = [
    { id: 'part-oil-5w30', sku: 'OIL-5W30-4L', name: 'Engine oil 5W-30 (4L)', unit: 'bottle', costLkr: 8200, priceLkr: 11500, stock: 14, reorderAt: 5 },
    { id: 'part-oil-filter', sku: 'FLT-OIL-01', name: 'Oil filter (common fit)', unit: 'pcs', costLkr: 1100, priceLkr: 1800, stock: 22, reorderAt: 8 },
    { id: 'part-air-filter', sku: 'FLT-AIR-01', name: 'Air filter (common fit)', unit: 'pcs', costLkr: 1900, priceLkr: 3200, stock: 4, reorderAt: 6 },
    { id: 'part-brake-pads', sku: 'BRK-PAD-F', name: 'Front brake pads', unit: 'set', costLkr: 6800, priceLkr: 9800, stock: 7, reorderAt: 3 },
    { id: 'part-battery-65', sku: 'BAT-65AH', name: 'Battery 65Ah', unit: 'pcs', costLkr: 26500, priceLkr: 33500, stock: 3, reorderAt: 2 },
    { id: 'part-wiper', sku: 'WPR-22', name: 'Wiper blade 22in', unit: 'pcs', costLkr: 850, priceLkr: 1500, stock: 18, reorderAt: 6 },
  ];
  return {
    parts,
    movements: parts.map((p) => ({
      id: `mov-open-${p.id}`, partId: p.id, delta: p.stock,
      reason: 'opening' as const, note: 'Demo opening stock',
      recordedAt: new Date().toISOString(),
    })),
  };
}

export function needsReorder(part: Part): boolean {
  return part.stock <= part.reorderAt;
}

export function applyMovement(
  state: InventoryState,
  movement: Omit<StockMovement, 'id' | 'recordedAt'>,
): InventoryState {
  const part = state.parts.find((p) => p.id === movement.partId);
  if (!part) throw new Error('Part not found.');
  if (!Number.isFinite(movement.delta) || movement.delta === 0) {
    throw new Error('Stock change cannot be zero.');
  }
  if (part.stock + movement.delta < 0) {
    throw new Error(`Not enough stock: ${part.name} has ${part.stock} ${part.unit}.`);
  }
  return {
    parts: state.parts.map((p) =>
      p.id === part.id ? { ...p, stock: p.stock + movement.delta } : p),
    movements: [
      { ...movement, id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, recordedAt: new Date().toISOString() },
      ...state.movements,
    ],
  };
}

/** Issue a part to a job: decrements stock, returns the job-line payload. */
export function issuePartToJob(
  state: InventoryState,
  partId: string,
  quantity: number,
  bookingId: string,
): { state: InventoryState; line: { kind: 'part'; description: string; quantity: number; unitPriceLkr: number; partId: string } } {
  const part = state.parts.find((p) => p.id === partId);
  if (!part) throw new Error('Part not found.');
  if (quantity <= 0) throw new Error('Quantity must be positive.');
  const next = applyMovement(state, {
    partId, delta: -quantity, reason: 'issued-to-job', bookingId,
    note: `Issued to job ${bookingId}`,
  });
  return {
    state: next,
    line: {
      kind: 'part',
      description: `${part.name} (${part.sku})`,
      quantity,
      unitPriceLkr: part.priceLkr,
      partId: part.id,
    },
  };
}

export const INVENTORY_KEY = 'garage-demo-inventory-v1';
export const INVENTORY_EVENT = 'garage-inventory-changed';

export function loadInventory(): InventoryState {
  try {
    const raw = window.localStorage.getItem(INVENTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InventoryState;
      if (Array.isArray(parsed.parts) && Array.isArray(parsed.movements)) return parsed;
    }
  } catch { /* fall through */ }
  const seeded = seedInventory();
  saveInventory(seeded);
  return seeded;
}

export function saveInventory(state: InventoryState): void {
  try {
    window.localStorage.setItem(INVENTORY_KEY, JSON.stringify(state));
  } catch { /* private mode */ }
  window.dispatchEvent(new Event(INVENTORY_EVENT));
  void import('./ops-sync.ts').then(m=>m.syncOps({inventory:state})).catch(()=>{});
}
