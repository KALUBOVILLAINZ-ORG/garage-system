'use client';

import { useEffect, useState } from 'react';
import { RIGHTS_LABELS, type RightsRequest } from '@/lib/privacy';
import styles from '../../app.module.css';

export function PrivacyQueueClient() {
  const [requests, setRequests] = useState<RightsRequest[] | null>(null);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = async () => {
    const res = await fetch('/api/privacy-rights', { cache: 'no-store' });
    if (!res.ok) {
      setError(res.status === 403
        ? 'Your role cannot view privacy rights requests (owner/manager only).'
        : 'Could not load requests.');
      setRequests([]);
      return;
    }
    const data = await res.json() as { requests: RightsRequest[] };
    setRequests(data.requests);
  };

  useEffect(() => {
    let cancelled = false;
    fetch('/api/privacy-rights', { cache: 'no-store' })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setError(res.status === 403
            ? 'Your role cannot view privacy rights requests (owner/manager only).'
            : 'Could not load requests.');
          setRequests([]);
          return;
        }
        const data = await res.json() as { requests: RightsRequest[] };
        if (!cancelled) setRequests(data.requests);
      })
      .catch(() => { if (!cancelled) { setError('Could not load requests.'); setRequests([]); } });
    return () => { cancelled = true; };
  }, []);

  const update = async (id: string, status: string) => {
    const res = await fetch('/api/privacy-rights', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, staffNote: notes[id] ?? '' }),
    });
    const data = await res.json() as { error?: string };
    if (!res.ok) { setError(data.error ?? 'Update failed.'); return; }
    setError('');
    await load();
  };

  if (requests === null) return <p className={styles.lede}>Loading requests…</p>;
  if (error && requests.length === 0) {
    return <div className={styles.empty}><h2>Privacy queue</h2><p>{error}</p></div>;
  }
  if (requests.length === 0) {
    return <div className={styles.empty}><h2>No privacy requests</h2><p>Customer rights requests will appear here.</p></div>;
  }

  return (
    <>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <div className={styles.grid}>
        {requests.map((r) => (
          <article key={r.id} className={styles.card}>
            <h2 className={styles.cardTitle}>{RIGHTS_LABELS[r.type]}</h2>
            <p className={styles.cardMeta}>
              {r.reference} · {r.status} · {r.createdAt.slice(0, 10)}
            </p>
            {r.note ? <p className={styles.cardText}>{r.note}</p> : null}
            {r.staffNote ? <p className={styles.cardText}>Staff note: {r.staffNote}</p> : null}
            <label className={styles.label} htmlFor={`note-${r.id}`}>Staff note / reason</label>
            <input id={`note-${r.id}`} className={styles.input} maxLength={500}
              value={notes[r.id] ?? ''}
              onChange={(e) => setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))} />
            <div className={styles.actions}>
              <button type="button" className={styles.secondary}
                onClick={() => void update(r.id, 'in-review')}>In review</button>
              <button type="button" className={styles.primary}
                onClick={() => void update(r.id, 'completed')}>Complete</button>
              <button type="button" className={styles.danger}
                onClick={() => void update(r.id, 'refused-with-reason')}>
                Refuse with reason
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
