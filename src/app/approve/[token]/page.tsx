import type { Metadata } from 'next';
import { garage } from '@/config/garage';
import styles from '../../app.module.css';
import { ApproveClient } from './approve-client';

export const metadata: Metadata = {
  title: `Approve estimate · ${garage.name}`,
  robots: { index: false, follow: false },
};
export default async function ApprovePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name}</p>
      <h1 className={styles.title}>Estimate approval</h1>
      <ApproveClient token={token} />
    </main>
  );
}
