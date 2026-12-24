'use client';

import { useEffect, useState } from 'react';
import { formatPrice } from '@/lib/format';
import {
  INVENTORY_EVENT, applyMovement, loadInventory, needsReorder, saveInventory,
  seedInventory, type InventoryState,
} from '@/lib/inventory';
import styles from '../../app.module.css';

export function InventoryClient() {
  const [state, setState] = useState<InventoryState | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const reload = () => setState(loadInventory());
    reload();
    window.addEventListener(INVENTORY_EVENT, reload);
    return () => window.removeEventListener(INVENTORY_EVENT, reload);
  }, []);

  if (!state) return <p className={styles.lede}>Loading stock…</p>;

  const adjust = (partId: string, delta: number, reason: 'received' | 'adjustment') => {
    try {
      const next = applyMovement(state, {
        partId, delta, reason,
        note: reason === 'received' ? 'Demo goods received' : 'Demo stock adjustment',
      });
      setState(next);
      saveInventory(next);
      setMessage('Stock updated (demo browser storage).');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Stock update failed.');
    }
  };

  const reorder = state.parts.filter(needsReorder);

  return (
    <>
      {message ? <p className={styles.demoNote} role="status">{message}</p> : null}
      {reorder.length > 0 ? (
        <p className={styles.demoNote} role="alert">
          Reorder needed: {reorder.map((p) => `${p.name} (${p.stock} left)`).join(', ')}.
        </p>
      ) : null}
      <table className={styles.invoiceTable}>
        <thead>
          <tr>
            <th scope="col">Part</th><th scope="col">Stock</th>
            <th scope="col">Sell price</th><th scope="col">Status</th><th scope="col">Adjust</th>
          </tr>
        </thead>
        <tbody>
          {state.parts.map((part) => (
            <tr key={part.id}>
              <td>{part.name}<br /><span className={styles.hint}>{part.sku} · cost {formatPrice(part.costLkr)}</span></td>
              <td>{part.stock} {part.unit}</td>
              <td>{formatPrice(part.priceLkr)}</td>
              <td>{needsReorder(part) ? <strong>Reorder</strong> : 'OK'}</td>
              <td>
                <button type="button" className={styles.chip} onClick={() => adjust(part.id, 5, 'received')}>
                  +5 received
                </button>{' '}
                <button type="button" className={styles.chip} onClick={() => adjust(part.id, -1, 'adjustment')}>
                  −1 adjust
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 style={{ marginTop: '2.5rem' }}>Recent stock movements</h2>
      <ul className={styles.invoiceNotes}>
        {state.movements.slice(0, 12).map((movement) => {
          const part = state.parts.find((p) => p.id === movement.partId);
          return (
            <li key={movement.id}>
              {movement.delta > 0 ? '+' : ''}{movement.delta} · {part?.name ?? movement.partId} ·{' '}
              {movement.reason}{movement.note ? ` · ${movement.note}` : ''}
            </li>
          );
        })}
      </ul>

      <p className={styles.demoNote}>
        Demo inventory lives in this browser.{' '}
        <button type="button" className={styles.chip}
          onClick={() => { const seeded = seedInventory(); setState(seeded); saveInventory(seeded); }}>
          Reset demo stock
        </button>
      </p>
    </>
  );
}
