/** Support issue reports: customers/staff report problems through
 * support channels instead of ad-hoc messages. Stored for staff
 * follow-up; contact details are used only to handle the request. */
export const SUPPORT_CATEGORIES = [
  'booking', 'portal', 'payment', 'vehicle', 'technical', 'other',
] as const;
export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];
export type SupportStatus = 'new' | 'in-progress' | 'resolved';
export type SupportRequest = {
  id: string;
  category: SupportCategory;
  description: string;
  contact: string;
  reference: string;
  status: SupportStatus;
  createdAt: string;
  staffNote: string;
};
export function isSupportCategory(v: unknown): v is SupportCategory {
  return typeof v === 'string' && (SUPPORT_CATEGORIES as readonly string[]).includes(v);
}
export function validateSupportInput(body: Record<string, unknown>): string | null {
  if (!isSupportCategory(body.category)) return 'Choose an issue type.';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (description.length < 10) return 'Describe the issue in a little more detail.';
  if (description.length > 2000) return 'Description is too long.';
  const contact = typeof body.contact === 'string' ? body.contact.trim() : '';
  if (contact.length > 120) return 'Contact detail is too long.';
  const reference = typeof body.reference === 'string' ? body.reference.trim() : '';
  if (reference.length > 40) return 'Booking reference is too long.';
  if (body.consent !== true) {
    return 'Please agree to your details being used to handle this support request.';
  }
  return null;
}
export function makeSupportRequest(
  body: Record<string, unknown>,
  now = new Date(),
): SupportRequest {
  return {
    id: `SUP-${now.getTime().toString(36).toUpperCase()}`,
    category: body.category as SupportCategory,
    description: String(body.description).trim().slice(0, 2000),
    contact: typeof body.contact === 'string' ? body.contact.trim().slice(0, 120) : '',
    reference: typeof body.reference === 'string' ? body.reference.trim().slice(0, 40) : '',
    status: 'new',
    createdAt: now.toISOString(),
    staffNote: '',
  };
}
