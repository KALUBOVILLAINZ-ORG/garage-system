'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { formatPrice } from '@/lib/format';
import { loadInventory, saveInventory } from '@/lib/inventory';
import {
  addSupplier, createPurchaseOrder, loadPurchasing, purchaseOrderTotal,
  receiveGoods, savePurchasing, type PurchasingState,
} from '@/lib/purchasing';
import styles from '../../app.module.css';

/** Suppliers / purchase orders / GRN (demo browser store, labelled). */
export function PurchasingClient() {
  const [state, setState] = useState<PurchasingState | null>(null);
  const [message, setMessage] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [po, setPo] = useState({ supplierId: '', partId: '', quantity: 5, unitCostLkr: 0 });
  const [grnQty, setGrnQty] = useState<Record<string, number>>({});
  const parts = loadInventorySafe();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadPurchasing());
  }, []);
  if (!state) return null;
  const persist = (next: PurchasingState, msg: string) => {
    setState(next); savePurchasing(next); setMessage(msg);
  };
  const onSupplier = (e: FormEvent) => {
    e.preventDefault();
    try { persist(addSupplier(state, { name: supplierName, phone: '', email: '' }), 'Supplier added (demo).'); setSupplierName(''); }
    catch (err) { setMessage(err instanceof Error ? err.message : 'Failed.'); }
  };
  const onPo = (e: FormEvent) => {
    e.preventDefault();
    try {
      const part = parts.find((p) => p.id === po.partId) ?? parts[0];
      const made = createPurchaseOrder(state, po.supplierId || state.suppliers[0]?.id, [{
        partId: part.id, quantity: po.quantity,
        unitCostLkr: po.unitCostLkr || part.costLkr,
      }]);
      persist(made.state, `Purchase order ${made.order.reference} created (demo).`);
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Failed.'); }
  };
  const onReceive = (orderId: string, partId: string) => {
    try {
      const qty = grnQty[orderId] ?? 1;
      const result = receiveGoods(state, loadInventory(), orderId, [{ partId, quantity: qty }]);
      saveInventory(result.inventory);
      persist(result.purchasing, `${result.grn.reference} received — stock updated via movement ledger.`);
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Receiving failed.'); }
  };
  return (
    <section aria-label="Suppliers and purchasing" style={{ marginTop: '2.5rem' }}>
      <h2>Suppliers, purchase orders &amp; GRN</h2>
      {message ? <p className={styles.demoNote} role="status">{message}</p> : null}
      <p className={styles.demoNote}>Demo purchasing in this browser. Receiving goods is the only path that adds purchased stock.</p>
      <form onSubmit={onSupplier} className={styles.actions}>
        <label className={styles.label}>New supplier
          <input className={styles.input} value={supplierName} required
            onChange={(e) => setSupplierName(e.target.value)} /></label>
        <button type="submit" className={styles.secondary}>Add supplier</button>
      </form>
      <form onSubmit={onPo} className={styles.card}>
        <h3 className={styles.cardTitle}>New purchase order</h3>
        <label className={styles.label}>Supplier
          <select className={styles.input} value={po.supplierId}
            onChange={(e) => setPo({ ...po, supplierId: e.target.value })}>
            <option value="">First supplier</option>
            {state.suppliers.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></label>
        <label className={styles.label}>Part
          <select className={styles.input} value={po.partId}
            onChange={(e) => setPo({ ...po, partId: e.target.value })}>
            <option value="">First part</option>
            {parts.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
          </select></label>
        <label className={styles.label}>Quantity
          <input className={styles.input} type="number" min={1} value={po.quantity}
            onChange={(e) => setPo({ ...po, quantity: Number(e.target.value) })} /></label>
        <label className={styles.label}>Unit cost LKR (0 = part cost)
          <input className={styles.input} type="number" min={0} value={po.unitCostLkr}
            onChange={(e) => setPo({ ...po, unitCostLkr: Number(e.target.value) })} /></label>
        <button type="submit" className={styles.primary}>Create purchase order</button>
      </form>
      {state.orders.length === 0 ? <p className={styles.lede}>No purchase orders yet.</p> : (
        <table className={styles.invoiceTable}><thead><tr>
          <th scope="col">PO</th><th scope="col">Supplier</th><th scope="col">Status</th>
          <th scope="col">Total</th><th scope="col">Receive (GRN)</th></tr></thead>
          <tbody>{state.orders.map((order) => {
            const line = order.lines[0];
            const part = parts.find((p) => p.id === line?.partId);
            return (<tr key={order.id}>
              <td>{order.reference}<br /><span className={styles.hint}>{part?.name} · {line?.received}/{line?.quantity}</span></td>
              <td>{state.suppliers.find((s) => s.id === order.supplierId)?.name}</td>
              <td>{order.status}</td><td>{formatPrice(purchaseOrderTotal(order))}</td>
              <td>{order.status !== 'received' && line ? (<>
                <input aria-label={`Receive quantity for ${order.reference}`} type="number" min={1}
                  style={{ width: '5rem' }} value={grnQty[order.id] ?? 1}
                  onChange={(e) => setGrnQty({ ...grnQty, [order.id]: Number(e.target.value) })} />{' '}
                <button type="button" className={styles.chip}
                  onClick={() => onReceive(order.id, line.partId)}>Receive GRN</button></>) : '—'}
              </td></tr>);
          })}</tbody></table>)}
      {state.grns.length > 0 ? (<>
        <h3>Goods received notes</h3>
        <ul className={styles.invoiceNotes}>
          {state.grns.slice(0, 8).map((g) => (
            <li key={g.id}>{g.reference} · {g.lines.map((l) => `${l.quantity} × ${parts.find((p) => p.id === l.partId)?.name ?? l.partId}`).join(', ')}</li>))}
        </ul></>) : null}
    </section>
  );
}
function loadInventorySafe() {
  try { return loadInventory().parts; } catch { return []; }
}
