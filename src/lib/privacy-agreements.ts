import { RETENTION_PROPOSAL } from './privacy.ts';

/**
 * Two strictly separate privacy agreements. The customer text is shown
 * only in customer flows (booking, Customer Portal, /privacy); the
 * staff text only in Staff Portal flows (login, acknowledgement gate,
 * settings). Neither audience is shown the other agreement in-app.
 *
 * Plain-language engineering draft aligned to Sri Lanka's Personal
 * Data Protection Act No. 9 of 2022 (as amended). Not legal advice:
 * a qualified Sri Lankan lawyer must review before real deployment,
 * and controller/DPO placeholders must be replaced with legal details.
 */
export const CUSTOMER_PRIVACY_AGREEMENT_VERSION = '2026-12-24-customer-v2';
export const STAFF_PRIVACY_AGREEMENT_VERSION = '2026-12-24-staff-v1';

export type PrivacyAudience = 'customer' | 'staff';
export type AgreementSection = {
  heading: string;
  /** Sinhala heading (customer version). Native-speaker review pending. */
  headingSi?: string;
  body: string[];
};
export type PrivacyAgreement = {
  audience: PrivacyAudience;
  title: string;
  version: string;
  intro: string;
  sections: AgreementSection[];
};

const retentionLines = RETENTION_PROPOSAL.map(
  (row) => `${row.data}: ${row.period}.`,
);

export const CUSTOMER_PRIVACY_AGREEMENT: PrivacyAgreement = {
  audience: 'customer',
  title: 'Customer Privacy Agreement',
  version: CUSTOMER_PRIVACY_AGREEMENT_VERSION,
  intro:
    'This agreement explains, in plain language, what personal data we collect when you book and track a service, why we collect it, how long we keep it, and the rights you have under Sri Lanka\u2019s Personal Data Protection Act No. 9 of 2022 (as amended). No account is created for you, and we never publish a list of bookings.',
  sections: [
    {
      heading: 'Who is responsible',
      headingSi: 'වගකිව යුතු පාර්ශ්වය',
      body: [
        'The garage named in the controller details shown with this agreement is the data controller. The privacy contact / Data Protection Officer (DPO) named there is your first contact for privacy questions or complaints.',
        'If we cannot resolve a complaint, you may complain to Sri Lanka\u2019s Data Protection Authority once its complaint channels are in operation.',
      ],
    },
    {
      heading: 'What we collect',
      headingSi: 'අප රැස් කරන දත්ත',
      body: [
        'Booking details: your name, phone number, vehicle plate and model, chosen service, date/time, and any notes you add.',
        'Job records: work done, parts used, estimates you approve or decline, invoices, and payments recorded at the garage.',
        'Consent proof: the time and version of this agreement you accepted, and separately whether you opted in to marketing.',
        'We do not knowingly collect data about children under 16. We do not ask for national identity numbers or card numbers, and no online card payment is taken. Please do not put such details in booking notes.',
      ],
    },
    {
      heading: 'Why we use it (purpose and lawful basis)',
      headingSi: 'දත්ත භාවිතා කරන හේතුව',
      body: [
        'To arrange, confirm and carry out your booking, show progress in the Customer Portal, prepare estimates/invoices, and keep service and accounting records. The bases are your consent, steps needed to perform the service you requested, and legal/accounting duties where they apply.',
        'Booking updates about your own job (confirmation, status, ready for collection) are part of the service, not marketing.',
        'Marketing messages are sent only if you tick the separate optional marketing box. Marketing consent is never required to book, and you can withdraw it at any time.',
      ],
    },
    {
      heading: 'Who can see it',
      headingSi: 'දත්ත දැකිය හැක්කේ කාටද',
      body: [
        'Only staff who need it for their role. For example, a mechanic sees the vehicle and the job, not your full phone number. Staff access is role-based and audited.',
        'We do not sell personal data. Your data is not shared with other garages unless you explicitly grant separate consent (for example a future vehicle-history sharing feature); that consent can be revoked and is never bundled into booking consent.',
        'Hosting or messaging providers, if enabled, act only on our instructions. Any transfer of data outside Sri Lanka will be assessed against the Act before such a provider is used.',
      ],
    },
    {
      heading: 'How long we keep it',
      headingSi: 'දත්ත තබා ගන්නා කාලය',
      body: [
        ...retentionLines,
        'Where the law requires financial records to be kept, an erasure request may be refused or delayed for those records. We will explain the reason rather than silently keeping data.',
      ],
    },
    {
      heading: 'Your rights',
      headingSi: 'ඔබේ අයිතිවාසිකම්',
      body: [
        'Subject to the Act and its commencement timetable, you may request access to and a copy of your data, correction of errors, erasure, restriction of processing, objection to processing, and withdrawal of consent (including marketing opt-out).',
        'Verify with your booking reference and phone number in the Customer Portal, then use the privacy rights section there, or contact the privacy contact. We verify identity before releasing data so your records are not given to someone else.',
      ],
    },
    {
      heading: 'Cookies and browser storage',
      headingSi: 'කුකීස් සහ බ්‍රවුසර ගබඩාව',
      body: [
        'We use no advertising or tracking cookies. Demo mode may store bookings/settings in your browser\u2019s local storage so the demo works on your device; that data stays on your device until you clear it. A production deployment should minimise browser storage of personal data.',
      ],
    },
    {
      heading: 'Security and breaches',
      headingSi: 'ආරක්ෂාව',
      body: [
        'Customer tracking requires both your booking reference and phone number; there is no public list of orders. Staff passwords are hashed, access is audited, and HTTPS is required in production.',
        'If a personal-data breach occurs, we will follow our breach response process, including notification to the Authority and affected people where the Act and its rules require it.',
      ],
    },
    {
      heading: 'Changes to this agreement',
      headingSi: 'මෙම ගිවිසුමේ වෙනස්කම්',
      body: [
        'Each version is numbered. The version you accepted is stored with your booking consent proof. Material changes will be shown in the booking flow and Customer Portal before they apply to new bookings.',
      ],
    },
  ],
};

export const STAFF_PRIVACY_AGREEMENT: PrivacyAgreement = {
  audience: 'staff',
  title: 'Staff Privacy Agreement',
  version: STAFF_PRIVACY_AGREEMENT_VERSION,
  intro:
    'This agreement applies only to staff using the Staff Portal. It explains what employee data is processed, how activity is monitored and audited, your confidentiality duties when handling customer personal data, and your own rights under Sri Lanka\u2019s Personal Data Protection Act No. 9 of 2022 (as amended). You must acknowledge the current version before entering the Staff Portal, and again when the version changes.',
  sections: [
    {
      heading: 'Employee data processed',
      headingSi: 'සැකසෙන සේවක දත්ත',
      body: [
        'Account data: username, display name, role, active status, and a hashed password (never the password itself).',
        'Operational data: bookings, job cards, payments, inventory and settings actions you create or change while working.',
        'Security data: sign-in successes and failures, acknowledgement of this agreement (version and time), privacy-rights decisions, exports, and audit-log entries for staff actions.',
      ],
    },
    {
      heading: 'Monitoring and audit logs',
      headingSi: 'අධීක්ෂණය සහ විගණන ලොග',
      body: [
        'Staff Portal activity is logged for security, accountability and customer-data protection. Logs may be reviewed by the owner/manager and used to investigate incidents, disputes or suspected misuse.',
        'Do not use another person\u2019s account, share your password, or attempt to bypass role permissions, rate limits or audit logging. Unauthorised access may also engage Sri Lanka\u2019s Computer Crimes Act.',
      ],
    },
    {
      heading: 'Confidentiality duty',
      headingSi: 'රහස්‍යභාවය පිළිබඳ යුතුකම',
      body: [
        'Customer names, phone numbers, vehicle plates, service history, invoices and notes are confidential personal data. Access them only when your role and the job require it.',
        'Never copy customer data to personal devices, chats, email or removable media; never photograph screens containing customer data; never disclose one customer\u2019s data to another customer or to any third party without an approved lawful reason.',
        'Lock or sign out of the Staff Portal when leaving a device unattended. Report lost devices or suspected credential compromise immediately.',
      ],
    },
    {
      heading: 'Role-based access and PII handling',
      headingSi: 'භූමිකාව අනුව ප්‍රවේශය සහ පුද්ගලික දත්ත හැසිරවීම',
      body: [
        'Permissions follow your role (for example, mechanics see masked contact details). If you believe your role gives you more access than your job needs, tell the owner/manager instead of using the extra access.',
        'Verify a customer\u2019s identity (booking reference + phone) before discussing or releasing their records. Handle privacy-rights requests only through the staff privacy queue, record reasons for refusals, and never delete financial records outside the approved retention process.',
      ],
    },
    {
      heading: 'Breach reporting duty',
      headingSi: 'දත්ත කඩවීම වාර්තා කිරීමේ යුතුකම',
      body: [
        'If you suspect a personal-data breach — wrong recipient, lost device, suspicious sign-in, accidental disclosure, or ransomware/malware — stop further disclosure, preserve evidence, and notify the owner/manager and privacy contact immediately, the same day you become aware.',
        'Management is responsible for assessing the breach and notifying Sri Lanka\u2019s Data Protection Authority and affected people where the Act and its rules require it (draft rules contemplate 72-hour notification; confirm current requirements with counsel). Do not notify customers or authorities yourself unless directed.',
      ],
    },
    {
      heading: 'Marketing and customer contact',
      headingSi: 'අලෙවිකරණය සහ පාරිභෝගික සම්බන්ධතාව',
      body: [
        'Only contact customers for their booking/job unless they gave separate marketing consent. Honour marketing opt-outs immediately and never use booking data for personal or side-business purposes.',
      ],
    },
    {
      heading: 'Your rights as staff',
      headingSi: 'කාර්ය මණ්ඩලයක් ලෙස ඔබේ අයිතිවාසිකම්',
      body: [
        'Subject to the Act and its commencement timetable, you may request access to your staff-account and audit data, correction of errors, and raise objections or complaints with the privacy contact / DPO named in the controller details. Some records (audit, financial, acknowledgement proof) may be retained where legally required or needed for accountability, with the reason explained.',
      ],
    },
    {
      heading: 'Consequences and acknowledgement',
      headingSi: 'ප්‍රතිවිපාක සහ පිළිගැනීම',
      body: [
        'Breaching this agreement may lead to access removal and disciplinary action under workplace policy and Sri Lankan employment law, in addition to any legal consequences for unlawful disclosure or unauthorised access.',
        'Acknowledging records your username, this agreement version, and the time. Acknowledgement does not waive your statutory rights.',
      ],
    },
  ],
};

export const PRIVACY_AGREEMENTS: Record<PrivacyAudience, PrivacyAgreement> = {
  customer: CUSTOMER_PRIVACY_AGREEMENT,
  staff: STAFF_PRIVACY_AGREEMENT,
};

export type StaffPrivacyAck = {
  username: string;
  version: string;
  acknowledgedAt: string;
};

/** Acknowledgement is current only for the exact current staff version. */
export function staffAckIsCurrent(
  ack: StaffPrivacyAck | null | undefined,
  currentVersion: string = STAFF_PRIVACY_AGREEMENT_VERSION,
): boolean {
  return Boolean(ack && ack.version === currentVersion && ack.acknowledgedAt);
}
