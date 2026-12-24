import type { Metadata } from 'next';
import Link from 'next/link';
import { garage } from '@/config/garage';
import { PRIVACY_NOTICE_VERSION, RETENTION_PROPOSAL } from '@/lib/privacy';
import styles from '../app.module.css';
import { PrivacyActions } from './privacy-actions';

export const metadata: Metadata = {
  title: `Customer Privacy Agreement · ${garage.name}`,
  description: 'How personal data is collected, used, retained and protected, and your rights under Sri Lankan law.',
};

/**
 * Privacy notice structured around Sri Lanka's Personal Data
 * Protection Act No. 9 of 2022 (as amended). Controller/DPO details
 * come from configuration/environment so a real garage must set its
 * legal identity before launch. Not legal advice.
 */
export default function PrivacyPage() {
  const controller = process.env.CONTROLLER_NAME || garage.privacy.controllerName;
  const controllerAddress = process.env.CONTROLLER_ADDRESS || garage.privacy.controllerAddress;
  const dpoName = process.env.DPO_NAME || garage.privacy.dpoName;
  const dpoEmail = process.env.DPO_EMAIL || garage.privacy.dpoEmail;
  const dpoPhone = process.env.DPO_PHONE || garage.privacy.dpoPhone;

  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name} · Privacy</p>
      <h1 className={styles.title}>Customer Privacy Agreement</h1>
      <p className={styles.lede}>
        Version {PRIVACY_NOTICE_VERSION}. This customer agreement explains
        what personal data we collect, why, how long we keep it, who can
        see it, and the rights you have under Sri Lanka&apos;s Personal
        Data Protection Act No. 9 of 2022. A separate Staff Privacy
        Agreement applies to staff and is shown only inside Staff Portal
        flows.
      </p>
      <PrivacyActions />

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Who is responsible (data controller)</h2>
        <p className={styles.hint}>
          {controller}, {controllerAddress}. Privacy contact / Data
          Protection Officer: {dpoName}, {dpoEmail}, {dpoPhone}. Contact
          us first with any privacy question or complaint; if we cannot
          resolve it, you may complain to Sri Lanka&apos;s Data Protection
          Authority once complaint channels are in operation.
        </p>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>What we collect and why</h2>
        <ul className={styles.invoiceNotes}>
          <li><strong>Booking:</strong> name, phone, vehicle plate/model, service, date/time and notes — used only to arrange, confirm and carry out your booking and to show you progress in the Customer Portal. No account is created and we never publish a list of bookings.</li>
          <li><strong>Job and payment records:</strong> work done, parts, estimates, invoices and payments — to complete the job, warranty/service history and accounting.</li>
          <li><strong>Optional marketing:</strong> only if you tick the separate marketing box. Service reminders about your own booking are not marketing. You can opt out at any time.</li>
          <li><strong>Staff accounts:</strong> username, role and a hashed password (never the password itself), plus an audit log of staff actions for security and accountability.</li>
          <li>We do not knowingly collect data about children under 16, and we do not ask for national identity numbers, card numbers or other data the booking does not need. Please do not put such details in booking notes.</li>
        </ul>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Who sees your data</h2>
        <p className={styles.hint}>
          Only staff who need it for their role: for example a mechanic
          sees the vehicle and job, not your full phone number. We do not
          sell personal data. Data is not shared with other garages
          unless you explicitly grant consent (for example a future
          vehicle-history sharing feature) and you can revoke that
          consent. Hosting or messaging providers, if used, act only on
          our instructions; cross-border transfers will be assessed
          against the Act before any such provider is enabled.
        </p>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>How long we keep it</h2>
        <ul className={styles.invoiceNotes}>
          {RETENTION_PROPOSAL.map((row) => (
            <li key={row.data}><strong>{row.data}:</strong> {row.period}.</li>
          ))}
        </ul>
        <p className={styles.hint}>
          Where the law requires us to keep financial records, an erasure
          request may be refused or delayed for those records; we will
          explain the reason rather than silently keeping data.
        </p>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Your rights</h2>
        <p className={styles.hint}>
          Subject to the Act and its commencement timetable, you may
          request access to and a copy of your data, correction,
          erasure, restriction of processing, objection, and withdrawal
          of consent (including marketing opt-out). Verify in the{' '}
          <Link href="/portal">Customer Portal</Link> with your booking
          reference and phone, then use the privacy rights section
          there — or contact the privacy contact above. We verify
          identity before releasing data so your records are not given
          to someone else.
        </p>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Cookies and browser storage</h2>
        <p className={styles.hint}>
          We use no advertising or tracking cookies. A strictly
          necessary, httpOnly session cookie keeps staff signed in to
          the Staff Portal. Demo mode may store bookings/settings in
          your browser&apos;s local storage so the demo works offline;
          that data stays on your device until you clear it, and a
          production deployment should minimise browser storage of
          personal data.
        </p>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Security</h2>
        <p className={styles.hint}>
          Access is role-based and audited, passwords are hashed,
          customer tracking requires both reference and phone, and
          transport encryption (HTTPS) is required in production. If a
          personal-data breach occurs, we will follow our breach
          response process, including notification to the Authority and
          affected people where the Act and its rules require it.
        </p>
      </section>
    </main>
  );
}
