import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { AuditClient } from './audit-client';
import styles from '../../app.module.css';
export const metadata: Metadata = { title: 'Audit log — Staff Portal' };
export default function Page(){return(<main id="main-content" className={styles.page}>
<p className={styles.eyebrow}>Staff Portal · Audit</p><h1 className={styles.title}>Audit log</h1>
<p className={styles.lede}>Staff actions recorded server-side (login, booking changes, ops updates, invoice issue, export). Owner/manager only — roles are a proposal pending validation.</p>
<StaffGate><AuditClient/></StaffGate></main>);}
