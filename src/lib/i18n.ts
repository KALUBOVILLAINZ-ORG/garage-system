/** Sinhala/English i18n foundation for key customer/staff strings.
 * Foundation only: not every string is translated yet (KNOWN_ISSUES).
 * Sinhala copy is simple/direct; native-speaker review still needed. */
export type Locale = 'en' | 'si';
export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' }, { id: 'si', label: 'සිංහල' },
];
const en = {
  bookService: 'Book a service', portal: 'Customer Portal', staff: 'Staff Portal',
  services: 'Services', home: 'Home', trackBooking: 'Track your booking',
  approveEstimate: 'Approve estimate', declineEstimate: 'Decline',
  estimate: 'Estimate', total: 'Total', payAtGarage: 'Pay at the garage',
  bookingReference: 'Booking reference', phone: 'Phone number',
  workshopQueue: 'Workshop queue', inventory: 'Inventory', reports: 'Reports',
  staffUsers: 'Staff users', signIn: 'Staff Portal sign in', signOut: 'Sign out',
  demoNote: 'Demo data — not a real garage yet.',
  printEstimate: 'Print / save PDF', language: 'Language',
} as const;
export type MessageKey = keyof typeof en;
const si: Record<MessageKey, string> = {
  bookService: 'සේවාවක් වෙන් කරන්න', portal: 'පාරිභෝගික ද්වාරය', staff: 'කාර්ය මණ්ඩලය',
  services: 'සේවා', home: 'මුල් පිටුව', trackBooking: 'ඔබේ වෙන් කිරීම බලන්න',
  approveEstimate: 'ඇස්තමේන්තුව අනුමත කරන්න', declineEstimate: 'ප්‍රතික්ෂේප කරන්න',
  estimate: 'ඇස්තමේන්තුව', total: 'මුළු එකතුව', payAtGarage: 'ගරාජයේදී ගෙවන්න',
  bookingReference: 'වෙන් කිරීමේ අංකය', phone: 'දුරකථන අංකය',
  workshopQueue: 'වැඩපොළ පෝලිම', inventory: 'තොගය', reports: 'වාර්තා',
  staffUsers: 'කාර්ය මණ්ඩල ගිණුම්', signIn: 'කාර්ය මණ්ඩල ඇතුළු වීම', signOut: 'ඉවත් වන්න',
  demoNote: 'ආදර්ශ දත්ත — තවම සැබෑ ගරාජයක් නොවේ.',
  printEstimate: 'මුද්‍රණය / PDF සුරකින්න', language: 'භාෂාව',
};
export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, si };
export function t(locale: Locale, key: MessageKey): string {
  return MESSAGES[locale]?.[key] ?? en[key];
}
export const LOCALE_KEY = 'garage-locale-v1';
export function loadLocale(): Locale {
  try { return window.localStorage.getItem(LOCALE_KEY) === 'si' ? 'si' : 'en'; } catch { return 'en'; }
}
export function saveLocale(locale: Locale): void {
  try { window.localStorage.setItem(LOCALE_KEY, locale); } catch { /* private */ }
  window.dispatchEvent(new CustomEvent('garage-locale-changed', { detail: locale }));
}
