'use client';

import { useEffect, useState } from 'react';
import { StaffGate } from '@/components/staff-gate';
import styles from '../../app.module.css';

type SupportRequest = {
  id: string; category: string; description: string; contact: string;
  reference: string; status: string; createdAt: string; staffNote: string;
};

function Inbox() {
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [message, setMessage] = useState('');
  const load = async () => {
    const r = await fetch('/api/support', { cache: 'no-store' });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { setMessage(data.error ?? 'Could not load support inbox.'); return; }
    setRequests(data.requests);
  };
  useEffect(() => {
    fetch('/api/support', { cache: 'no-store' }).then(async (r) => {
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setMessage(data.error ?? 'Could not load support inbox.'); return; }
      setRequests(data.requests);
    }).catch(() => setMessage('Could not load support inbox.'));
  }, []);
  const patch = async (id: string, status: string) => {
    const r = await fetch('/api/support', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    const data = await r.json().catch(() => ({}));
    setMessage(r.ok ? 'Support request updated.' : data.error ?? 'Update failed.');
    if (r.ok) void load();
  };
  return (
    <>
      {message ? <p className={styles.demoNote} role="status">{message}</p> : null}
      {requests.length === 0 ? (
        <div className={styles.empty}><h2>No support requests</h2>
          <p>Issues reported through the support page will appear here.</p></div>
      ) : (
        <table className={styles.invoiceTable}><thead><tr>
          <th scope="col">Request</th><th scope="col">Issue</th>
          <th scope="col">Contact</th><th scope="col">Status</th>
        </tr></thead><tbody>
          {requests.map((r) => (
            <tr key={r.id}>
              <td>{r.id}<br /><span className={styles.hint}>{r.category} · {new Date(r.createdAt).toLocaleString()}{r.reference ? ` · ${r.reference}` : ''}</span></td>
              <td>{r.description}</td>
              <td>{r.contact || '—'}</td>
              <td>
                <select aria-label={`Status for ${r.id}`} value={r.status}
                  onChange={(e) => void patch(r.id, e.target.value)}>
                  <option value="new">New</option>
                  <option value="in-progress">In progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody></table>
      )}
    </>
  );
}

export function StaffSupportClient() {
  return <StaffGate><Inbox /></StaffGate>;
}
