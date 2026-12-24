# Privacy — Sri Lanka PDPA alignment

Engineering controls aligned to the Personal Data Protection Act
No. 9 of 2022 (as amended in 2025). **Not legal advice.** A qualified
Sri Lankan lawyer must review the privacy notice, lawful bases,
retention schedule, DPO appointment/registration duties and breach
notification process before a real deployment. Core provisions have a
phased commencement timetable (Parts I and III from 1 Jan 2027; Part II
data-subject rights on a later gazetted date) — the system is built to
the standard now rather than waiting.

## Implemented
- Privacy notice at `/privacy` (controller identity, purposes,
  recipients, retention proposal, rights, DPO contact, complaint
  route, cookies/browser storage, marketing consent, children under
  16 not collected). Controller/DPO via `CONTROLLER_NAME`,
  `CONTROLLER_ADDRESS`, `DPO_NAME`, `DPO_EMAIL`, `DPO_PHONE` env or
  `src/config/garage.ts` placeholders that must be replaced.
- Booking form: explicit privacy consent (required, timestamp +
  notice version + purpose stored) separate from optional marketing
  opt-in (unchecked by default, withdrawable in the Customer Portal).
- Data minimisation: no account, no NIC/card data, notes length-capped
  and sanitised, mechanic role sees masked name/phone and no notes.
- Rights flow: verified (reference + phone) access/export of own
  data, rectification, erasure (queued review, legal-hold explanation,
  refusal requires a recorded reason), restriction, objection,
  marketing opt-out. Staff queue at `/staff/privacy`
  (owner/manager `privacy.rights` permission), all audited.
- No public booking list; customer endpoints never expose seed/other
  customers; no personal data in URLs.

## Records of processing (summary)
| Activity | Data | Purpose / basis | Recipients | Retention proposal |
|---|---|---|---|---|
| Booking | name, phone, plate/model, service, notes, consent proof | Arrange/perform booking; consent + contract steps | Staff by role | 6 years after completion* |
| Job/invoice/payment | work, parts, amounts | Service, warranty, accounting/legal duty | Staff by role, accountant | 6 years* |
| Notifications | phone, reference, status | Booking updates; consent/contract | Messaging provider only if enabled | Outbox 12 months |
| Marketing | phone, opt-in proof | Offers/reminders; consent only | None by default | Until withdrawn |
| Staff auth/audit | username, role, hashed password, action log | Security, accountability | Owner/manager | Audit 24 months |
| Rights requests | reference, type, note, decision | PDPA compliance | Owner/manager | 24 months after completion |

*Confirm statutory tax/accounting periods with an accountant/lawyer.

## Breach response runbook (proposal)
1. Contain: revoke sessions/secrets, disable affected access, preserve logs.
2. Assess scope: what data, whose, how many, likely harm; record timeline.
3. Notify the Data Protection Authority and affected people where the
   Act/rules require (draft rules contemplate 72-hour notification —
   confirm current requirement with counsel immediately).
4. Remediate root cause, rotate credentials, review audit log.
5. Document decisions and lessons; update this runbook.

## Cross-border / processors
No third-party runtime requests by default (fonts self-hosted). Any
hosting, messaging or analytics processor, especially outside Sri
Lanka, needs a PDPA transfer assessment and processor terms first.

## Related law context (docs only)
Electronic Transactions Act (electronic records/signatures context)
and Computer Crimes Act (unauthorised access offences) inform the
security controls in docs/SECURITY.md; they do not change the design.

## Two separate agreements (dialogues)
- **Customer Privacy Agreement** (`2026-12-24-customer-v2`): shown in an
  accessible modal from the booking consent link (accept ticks consent),
  the Customer Portal rights section, and `/privacy`. Consent proof on
  the booking stores this version + timestamp; marketing opt-in stays
  separate and optional. Sinhala section headings included (native
  review pending).
- **Staff Privacy Agreement** (`2026-12-24-staff-v1`): shown only in
  Staff Portal flows — login page, mandatory acknowledgement gate after
  sign-in, and staff settings. Acknowledgement (username, version, time)
  is recorded via `/api/privacy-ack` (migration 008); a version change
  requires re-acknowledgement before entering the Staff Portal.
- Customers are never shown the staff agreement in-app and staff entry
  points never show the customer agreement. `/privacy` is the customer
  agreement page. Both texts are engineering drafts, not legal advice;
  Sri Lankan legal review and real controller/DPO details are required
  before launch.
