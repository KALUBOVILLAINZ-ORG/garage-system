'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { ROLE_LABELS, type StaffRole } from '@/lib/roles';
import styles from '../../app.module.css';

type User = { id: string; username: string; email?: string | null; displayName: string; role: StaffRole; active: boolean; demo: boolean };
export function UsersClient() {
  const [users, setUsers] = useState<User[]>([]);
  const [mode, setMode] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({ username: '', email: '', displayName: '', role: 'mechanic' as StaffRole, password: '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const load = async () => {
    const r = await fetch('/api/staff-users', { cache: 'no-store' });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { setMessage(data.error ?? 'Could not load staff users (owner role required).'); return; }
    setUsers(data.users); setMode(data.dataMode);
  };
  useEffect(() => {
    fetch('/api/staff-users', { cache: 'no-store' }).then(async (r) => {
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { setMessage(data.error ?? 'Could not load staff users (owner role required).'); return; }
      setUsers(data.users); setMode(data.dataMode);
    }).catch(() => setMessage('Could not load staff users.'));
  }, []);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    const r = await fetch('/api/staff-users', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
    });
    const data = await r.json().catch(() => ({}));
    setMessage(r.ok ? `Created ${data.user.username} (${data.user.role}).` : data.error ?? 'Create failed.');
    if (r.ok) { setForm({ username: '', email: '', displayName: '', role: 'mechanic', password: '' }); void load(); }
  };
  const patch = async (id: string, body: Record<string, unknown>) => {
    const r = await fetch('/api/staff-users', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ...body }),
    });
    const data = await r.json().catch(() => ({}));
    setMessage(r.ok ? 'Staff user updated.' : data.error ?? 'Update failed.');
    if (r.ok) void load();
  };
  const changePw = async (e: FormEvent) => {
    e.preventDefault();
    const r = await fetch('/api/auth/change-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pw),
    });
    const data = await r.json().catch(() => ({}));
    setMessage(r.ok ? 'Password changed.' : data.error ?? 'Password change failed.');
    if (r.ok) setPw({ currentPassword: '', newPassword: '' });
  };
  return (<>
    {message ? <p className={styles.demoNote} role="status">{message}</p> : null}
    <p className={styles.demoNote}>Data mode: {mode || '…'} — demo accounts are labelled; roles are a proposal pending validation.</p>
    <table className={styles.invoiceTable}><thead><tr>
      <th scope="col">User</th><th scope="col">Role</th><th scope="col">Active</th><th scope="col">Actions</th>
    </tr></thead><tbody>
      {users.map((u) => (<tr key={u.id}>
        <td>{u.displayName}<br /><span className={styles.hint}>@{u.username}{u.email ? ` · ${u.email}` : ''}{u.demo ? ' · demo' : ''}</span></td>
        <td><select aria-label={`Role for ${u.username}`} value={u.role}
          onChange={(e) => void patch(u.id, { role: e.target.value })}>
          {(Object.keys(ROLE_LABELS) as StaffRole[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select></td>
        <td>{u.active ? 'Yes' : 'No'}</td>
        <td><button type="button" className={styles.chip}
          onClick={() => void patch(u.id, { active: !u.active })}>
          {u.active ? 'Deactivate' : 'Activate'}</button></td>
      </tr>))}
    </tbody></table>
    <section className={styles.card}><h2 className={styles.cardTitle}>Create staff user (owner only)</h2>
      <form onSubmit={create}>
        <label className={styles.label}>Username<input className={styles.input} required value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })} autoComplete="off" /></label>
        <label className={styles.label}>Email (sign-in)<input className={styles.input} type="email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="off" /></label>
        <label className={styles.label}>Display name<input className={styles.input} value={form.displayName}
          onChange={(e) => setForm({ ...form, displayName: e.target.value })} /></label>
        <label className={styles.label}>Role<select className={styles.input} value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })}>
          {(Object.keys(ROLE_LABELS) as StaffRole[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </select></label>
        <label className={styles.label}>Temporary password (10+ chars)<input className={styles.input} type="password" required
          value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" /></label>
        <button type="submit" className={styles.primary}>Create user</button>
      </form></section>
    <section className={styles.card}><h2 className={styles.cardTitle}>Change my password</h2>
      <form onSubmit={changePw}>
        <label className={styles.label}>Current password<input className={styles.input} type="password" required
          value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></label>
        <label className={styles.label}>New password (10+ chars)<input className={styles.input} type="password" required
          value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></label>
        <button type="submit" className={styles.primary}>Change password</button>
      </form></section>
  </>);
}
