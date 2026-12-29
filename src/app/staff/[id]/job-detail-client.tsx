'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { BookingCard } from '@/components/booking-card';
import {
  STATUS_LABELS, advanceBooking, canCancel, cancelBooking, nextStatus,
} from '@/lib/bookings';
import { formatDate, formatPrice } from '@/lib/format';
import {
  issuePartToJob, loadInventory, saveInventory, type InventoryState,
} from '@/lib/inventory';
import {
  JOB_CARDS_EVENT, addJobLine, jobCardFor, jobTotals, recordPayment,
  removeJobLine, saveJobCard, setApproval,
  type JobCard, type JobLineKind, type PaymentMethod,
} from '@/lib/job-card';
import { defaultSettings, loadSettings, type GarageSettings } from '@/lib/settings';
import { useBookings } from '@/lib/use-bookings';
import styles from '../../app.module.css';

export function JobDetailClient({ id }: { id: string }) {
  const { bookings, update, mode } = useBookings();
  const [card, setCard] = useState<JobCard | null>(null);
  const [inventory, setInventory] = useState<InventoryState | null>(null);
  const [message, setMessage] = useState('');
  const [lineKind, setLineKind] = useState<JobLineKind>('labour');
  const [lineDesc, setLineDesc] = useState('');
  const [lineQty, setLineQty] = useState('1');
  const [linePrice, setLinePrice] = useState('');
  const [partId, setPartId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payNote, setPayNote] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceNote, setInvoiceNote] = useState('');

  const booking = bookings?.find((b) => b.id === id || b.reference === id);

  useEffect(() => {
    if (!booking) return;
    const reload = () => setCard(jobCardFor(booking));
    // Sync from browser demo stores (external systems).
    reload();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInventory(loadInventory());
    window.addEventListener(JOB_CARDS_EVENT, reload);
    return () => window.removeEventListener(JOB_CARDS_EVENT, reload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking?.id]);

  // First render matches server HTML (config defaults); stored demo
  // settings apply after mount only.
  const [settings, setSettings] = useState<GarageSettings>(() => defaultSettings());
  useEffect(() => {
    // Sync from browser demo store (external system).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    try { setSettings(loadSettings()); } catch { /* defaults */ }
  }, []);
  const totals = card ? jobTotals(card, settings.tax) : null;

  if (bookings === null) return <p className={styles.lede}>Loading job…</p>;
  if (!booking) {
    return (
      <div className={styles.empty}>
        <h2>Job not found</h2>
        <p>This booking is not in the {mode === 'api' ? 'API' : 'demo'} data available here.</p>
        <div className={styles.actions} style={{ justifyContent: 'center' }}>
          <Link href="/staff" className={styles.primary}>Back to staff queue</Link>
        </div>
      </div>
    );
  }
  if (!card || !totals) return <p className={styles.lede}>Loading job card…</p>;

  const next = nextStatus(booking.status);
  const apply = (change: typeof advanceBooking) =>
    update(bookings.map((item) => (item.id === booking.id ? change(item) : item)));
  const persist = (nextCard: JobCard) => { setCard(nextCard); saveJobCard(nextCard); };
  const guard = (fn: () => void) => {
    try { setMessage(''); fn(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Something went wrong.'); }
  };

  const onAddLine = (event: FormEvent) => {
    event.preventDefault();
    guard(() => {
      if (lineKind === 'part' && partId && inventory) {
        const issued = issuePartToJob(inventory, partId, Number(lineQty), booking.id);
        setInventory(issued.state);
        saveInventory(issued.state);
        persist(addJobLine(card, issued.line));
        setMessage('Part issued from demo stock and added to the job card.');
      } else {
        persist(addJobLine(card, {
          kind: lineKind, description: lineDesc,
          quantity: Number(lineQty), unitPriceLkr: Number(linePrice),
        }));
        setMessage('Line added. If the estimate was approved, it returns to draft for re-approval.');
      }
      setLineDesc(''); setLinePrice(''); setLineQty('1');
    });
  };

  const onPayment = (event: FormEvent) => {
    event.preventDefault();
    guard(() => {
      persist(recordPayment(card, {
        method: payMethod, amountLkr: Number(payAmount), note: payNote,
      }));
      setPayAmount(''); setPayNote('');
      setMessage('Payment recorded (pay-at-garage / bank transfer only — no online card payment).');
    });
  };

  return (
    <>
      <div className={styles.actions}>
        <Link href="/staff" className={styles.secondary}>← Staff Portal</Link>
        <Link href="/staff/inventory" className={styles.secondary}>Inventory</Link>
        <button type="button" className={styles.secondary} onClick={() => window.print()}>
          Print estimate / invoice
        </button>
        <button type="button" className={styles.secondary} onClick={async () => {
          try { const r = await fetch('/api/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: booking.id }) });
            const d = await r.json() as { invoice?: { number: string; taxNote: string }; error?: string };
            if (!r.ok || !d.invoice) throw new Error(d.error ?? 'Could not issue invoice. Sync the job card first (staff sign-in required).');
            setInvoiceNumber(d.invoice.number); setInvoiceNote(d.invoice.taxNote); setMessage(`Invoice ${d.invoice.number} issued.`);
          } catch (e) { setMessage(e instanceof Error ? e.message : 'Could not issue invoice.'); } }}>
          Issue invoice number
        </button>
      </div>
      {message ? <p className={styles.demoNote} role="status">{message}</p> : null}
      <BookingCard booking={booking} showTimeline>
        <div className={styles.actions}>
          {next ? (
            <button type="button" className={styles.primary} onClick={() => apply(advanceBooking)}>
              Move to {STATUS_LABELS[next]}
            </button>
          ) : null}
          {canCancel(booking.status) ? (
            <button type="button" className={styles.danger} onClick={() => apply(cancelBooking)}>
              Cancel booking
            </button>
          ) : null}
          <a className={styles.secondary} href={`tel:${booking.phone.replace(/\s/g, '')}`}>
            Call customer
          </a>
        </div>
      </BookingCard>

      <section className={styles.invoice} aria-label="Job card estimate and invoice">
        <div className={styles.invoiceHead}>
          <div>
            <h2>{settings.name}</h2>
            <p>{settings.address} · {settings.phone}</p>
            {settings.isDemo ? <p>Demo preset — not a real garage or tax invoice.</p> : null}
          </div>
          <div>
            <p><strong>Job card / estimate</strong></p>
            <p>{booking.reference}</p>
            <p>{formatDate(booking.date)} · {booking.timeSlot}</p>
            <p>Approval: <strong>{card.approval}</strong></p>{invoiceNumber ? <p>Invoice: <strong>{invoiceNumber}</strong></p> : null}{invoiceNote ? <p>{invoiceNote}</p> : null}
          </div>
        </div>
        <p>
          {booking.customerName} · {booking.phone}<br />
          {booking.vehiclePlate}{booking.vehicleModel ? ` · ${booking.vehicleModel}` : ''}
        </p>
        <table className={styles.invoiceTable}>
          <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Amount</th><th scope="col"><span className={styles.hint}>Remove</span></th></tr></thead>
          <tbody>
            {card.lines.map((line) => (
              <tr key={line.id}>
                <td>{line.description} <span className={styles.hint}>({line.kind})</span></td>
                <td>{line.quantity}</td>
                <td>{formatPrice(Math.round(line.quantity * line.unitPriceLkr))}</td>
                <td>
                  <button type="button" className={styles.chip} aria-label={`Remove ${line.description}`}
                    onClick={() => guard(() => persist(removeJobLine(card, line.id)))}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
            <tr><th scope="row" colSpan={2}>Subtotal</th><td>{formatPrice(totals.subtotalLkr)}</td><td /></tr>
            {totals.discountLkr > 0 ? (
              <tr><th scope="row" colSpan={2}>Discount</th><td>−{formatPrice(totals.discountLkr)}</td><td /></tr>
            ) : null}
            <tr><th scope="row" colSpan={2}>{totals.taxLabel} ({totals.taxRatePercent}%)</th><td>{formatPrice(totals.taxLkr)}</td><td /></tr>
            <tr><th scope="row" colSpan={2}>Total</th><td><strong>{formatPrice(totals.totalLkr)}</strong></td><td /></tr>
            <tr><th scope="row" colSpan={2}>Paid</th><td>{formatPrice(totals.paidLkr)}</td><td /></tr>
            <tr><th scope="row" colSpan={2}>Balance due</th><td><strong>{formatPrice(totals.balanceLkr)}</strong></td><td /></tr>
          </tbody>
        </table>

        <div className={styles.actions}>
          {card.approval === 'draft' || card.approval === 'declined' ? (
            <button type="button" className={styles.primary}
              onClick={() => guard(() => persist(setApproval(card, 'sent')))}>
              Send estimate for approval
            </button>
          ) : null}
          {card.approval === 'sent' ? (
            <><p className={styles.hint}>Waiting for customer approval in the portal, or send the signed approval link:</p>
            <button type="button" className={styles.secondary} onClick={async () => {
              try { const r = await fetch('/api/approval-link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: booking.id }) });
                const d = await r.json() as { url?: string; error?: string };
                if (!r.ok || !d.url) throw new Error(d.error ?? 'Could not create approval link.');
                const full = `${window.location.origin}${d.url}`;
                await navigator.clipboard?.writeText(full).catch(() => {});
                setMessage(`Approval link (copied if permitted): ${full}`);
              } catch (e) { setMessage(e instanceof Error ? e.message : 'Could not create approval link.'); } }}>
              Create customer approval link</button></>
          ) : null}
          {card.approval === 'approved' ? (
            <p className={styles.hint}>Customer approved this estimate total.</p>
          ) : null}
        </div>

        {card.payments.length > 0 ? (
          <>
            <h3>Payments recorded</h3>
            <ul className={styles.invoiceNotes}>
              {card.payments.map((p) => (
                <li key={p.id}>{formatPrice(p.amountLkr)} · {p.method}{p.note ? ` · ${p.note}` : ''}</li>
              ))}
            </ul>
          </>
        ) : null}
        <ul className={styles.invoiceNotes}>
          <li>Tax-invoice layout preview. It is a tax invoice only when the garage tax registration/rate are configured (TAX_REGISTERED) and the preset is not demo; otherwise it is a guide/demo document.</li>
          <li>Pay at the garage or by bank transfer. No online card payment is taken.</li>
          <li>Job-card data is demo browser storage in this slice; production belongs in PostgreSQL (see db/migrations/002).</li>
        </ul>
      </section>

      <section aria-label="Add job line">
        <h2>Add labour / part line</h2>
        <form className={styles.form} onSubmit={onAddLine}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="line-kind">Kind</label>
            <select id="line-kind" className={styles.select} value={lineKind}
              onChange={(e) => setLineKind(e.target.value as JobLineKind)}>
              <option value="labour">Labour</option>
              <option value="part">Part (from demo stock)</option>
              <option value="service">Service</option>
              <option value="other">Other</option>
            </select>
          </div>
          {lineKind === 'part' ? (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="line-part">Part</label>
              <select id="line-part" className={styles.select} value={partId}
                onChange={(e) => setPartId(e.target.value)} required>
                <option value="">Choose a part…</option>
                {(inventory?.parts ?? []).map((part) => (
                  <option key={part.id} value={part.id} disabled={part.stock <= 0}>
                    {part.name} — {formatPrice(part.priceLkr)} · stock {part.stock}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="line-desc">Description</label>
                <input id="line-desc" className={styles.input} value={lineDesc}
                  onChange={(e) => setLineDesc(e.target.value)} required maxLength={160} />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="line-price">Unit price (LKR)</label>
                <input id="line-price" className={styles.input} type="number" min="0" step="1"
                  value={linePrice} onChange={(e) => setLinePrice(e.target.value)} required />
              </div>
            </>
          )}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="line-qty">Quantity</label>
            <input id="line-qty" className={styles.input} type="number" min="0.1" step="0.1"
              value={lineQty} onChange={(e) => setLineQty(e.target.value)} required />
          </div>
          <div className={`${styles.actions} ${styles.fullWidth}`}>
            <button type="submit" className={styles.primary}>Add line</button>
          </div>
        </form>
      </section>

      <section aria-label="Record payment">
        <h2>Record payment</h2>
        <form className={styles.form} onSubmit={onPayment}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="pay-amount">Amount (LKR)</label>
            <input id="pay-amount" className={styles.input} type="number" min="1" step="1"
              value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
            <p className={styles.hint}>Balance due: {formatPrice(totals.balanceLkr)}</p>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="pay-method">Method</label>
            <select id="pay-method" className={styles.select} value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}>
              <option value="cash">Cash at garage</option>
              <option value="bank-transfer">Bank transfer</option>
              <option value="card-at-garage">Card at garage terminal</option>
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="pay-note">Note (optional)</label>
            <input id="pay-note" className={styles.input} value={payNote}
              onChange={(e) => setPayNote(e.target.value)} maxLength={200} />
          </div>
          <div className={`${styles.actions} ${styles.fullWidth}`}>
            <button type="submit" className={styles.primary} disabled={totals.balanceLkr <= 0}>
              Record payment
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
