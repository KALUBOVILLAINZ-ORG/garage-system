import type { Metadata } from 'next';
import { JobDetailClient } from './job-detail-client';
import styles from '../../app.module.css';
import { StaffGate } from '@/components/staff-gate';

export const metadata: Metadata = { title: 'Job detail — Staff Portal' };

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>Staff Portal · Job card</p>
      <h1 className={styles.title}>Job detail</h1>
      <StaffGate><JobDetailClient id={decodeURIComponent(id)} /></StaffGate>
    </main>
  );
}
