import type { Metadata } from 'next';
import { StaffGate } from '@/components/staff-gate';
import { CalendarClient } from './calendar-client';
import styles from '../../app.module.css';
export const metadata: Metadata = { title: 'Bay schedule — Staff Portal' };
export default function Page(){return(<main id="main-content" className={styles.page}>
<p className={styles.eyebrow}>Staff Portal · Schedule</p><h1 className={styles.title}>Booking calendar & bays</h1>
<p className={styles.lede}>Each slot shows bay occupancy against booking capacity. Demo bay assignment is by booking order; production assignment belongs on the booking record.</p>
<StaffGate><CalendarClient/></StaffGate></main>);}
