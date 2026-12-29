'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { garage } from '@/config/garage';
import {
  createBooking,
  isSlotFull,
  serviceById,
  validateBooking,
  type Booking,
  type BookingErrors,
  type BookingInput,
} from '@/lib/bookings';
import { formatDate, formatDuration, formatPrice, todayIso } from '@/lib/format';
import { createBookingViaApiClient, useBookings } from '@/lib/use-bookings';
import styles from '../app.module.css';
import { PrivacyAgreementButton } from '@/components/privacy-agreement-dialog';
import { useLocale } from '@/components/locale-provider';
import { SERVICE_MESSAGE_KEYS, type MessageKey } from '@/lib/i18n';

const bookableServices = garage.services.filter((s) => s.bookableOnline);

export function BookingForm() {
  const { t } = useLocale();
  const sName=(id:string,fb:string)=>{const k=SERVICE_MESSAGE_KEYS[id];return k?t(k.name):fb;};
  const searchParams = useSearchParams();
  const requestedService = searchParams.get('service') ?? '';
  const { bookings, update } = useBookings();

  const [input, setInput] = useState<BookingInput>(() => ({
    serviceId: bookableServices.some((s) => s.id === requestedService)
      ? requestedService
      : (bookableServices[0]?.id ?? ''),
    customerName: '',
    phone: '',
    vehiclePlate: '',
    vehicleModel: '',
    date: '',
    timeSlot: garage.booking.timeSlots[0],
    notes: '',
    privacyConsent: false,
    marketingOptIn: false,
  }));
  const [errors, setErrors] = useState<BookingErrors>({});
  const [minDate, setMinDate] = useState<string | undefined>(undefined);
  useEffect(() => {
    // Date depends on the visitor's timezone/clock: set after mount so
    // server and first client render are identical.
    const today = todayIso();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinDate(today);
    setInput((prev) => (prev.date ? prev : { ...prev, date: today }));
  }, []);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  const service = useMemo(() => serviceById(input.serviceId), [input.serviceId]);
  const consultationService =
    requestedService && !bookableServices.some((s) => s.id === requestedService)
      ? serviceById(requestedService)
      : undefined;

  const set = (field: keyof BookingInput) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const value = event.target instanceof HTMLInputElement && event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setInput((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const [submitting, setSubmitting] = useState(false);
  const [apiNote, setApiNote] = useState('');

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const existing = bookings ?? [];
    const validation = validateBooking(input, existing, todayIso());
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      document
        .querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
      return;
    }
    setSubmitting(true);
    // API first (server validation + repository); graceful local demo
    // fallback when the API is unavailable. Either way the booking is
    // mirrored locally so portal/staff demo sync keeps working.
    const apiBooking = await createBookingViaApiClient({ ...input });
    const booking = apiBooking ?? createBooking(input, existing);
    setApiNote(apiBooking
      ? 'Saved through the booking API and mirrored in this browser for staff demo sync.'
      : 'Booking API unavailable, so this demo booking was saved in this browser only.');
    update([booking, ...existing.filter((b) => b.id !== booking.id && b.reference !== booking.reference)]);
    setSubmitting(false);
    setConfirmed(booking);
  };

  if (confirmed) {
    const confirmedService = serviceById(confirmed.serviceId);
    return (
      <div>
        <div className={styles.summary} role="status">
          <strong>Booking requested — {confirmed.reference}</strong>
          <p>
            {confirmedService?.name} for {confirmed.vehiclePlate} on{' '}
            {formatDate(confirmed.date)} at {confirmed.timeSlot}. The garage
            confirms requests before work begins; no payment is taken online
            in this demo.
          </p>
          {apiNote ? <p className={styles.hint}>{apiNote}</p> : null}
        </div>
        <div className={styles.actions}>
          <Link href={`/portal?reference=${encodeURIComponent(confirmed.reference)}`} className={styles.primary}>
            {t('trackInPortal')}
          </Link>
          <Link href="/support" className={styles.secondary}>
            {t('support')}
          </Link>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => setConfirmed(null)}
          >
            Make another booking
          </button>
        </div>
      </div>
    );
  }

  const ERROR_KEYS: Partial<Record<keyof BookingInput, MessageKey>> = {
    serviceId: 'errService', customerName: 'errName', phone: 'errPhone',
    vehiclePlate: 'errPlate', date: 'errDate', timeSlot: 'errSlot',
    privacyConsent: 'errPrivacy',
  };
  const fieldError = (field: keyof BookingInput) =>
    errors[field] ? (
      <p className={styles.error} id={`${field}-error`}>
        {ERROR_KEYS[field] ? t(ERROR_KEYS[field]!) : errors[field]}
      </p>
    ) : null;

  const describedBy = (field: keyof BookingInput) =>
    errors[field] ? `${field}-error` : undefined;

  return (
    <>
      {consultationService ? (
        <p className={styles.demoNote} role="note">
          {consultationService.name} is quoted after inspection, so it cannot
          be booked online yet. Call{' '}
          <a href={`tel:${garage.phone.replace(/\s/g, '')}`}>{garage.phone}</a>{' '}
          to arrange a consultation, or choose another service below.
        </p>
      ) : null}

      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={`${styles.field} ${styles.fullWidth}`}>
          <label className={styles.label} htmlFor="serviceId">
            {t('service')}
          </label>
          <select
            id="serviceId"
            className={styles.select}
            value={input.serviceId}
            onChange={set('serviceId')}
            aria-invalid={Boolean(errors.serviceId)}
            aria-describedby={describedBy('serviceId')}
          >
            {bookableServices.map((option) => (
              <option key={option.id} value={option.id}>
                {sName(option.id, option.name)} — {formatPrice(option.priceLkr)} ·{' '}
                {formatDuration(option.durationMinutes)}
              </option>
            ))}
          </select>
          {fieldError('serviceId')}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="customerName">
            {t('yourName')}
          </label>
          <input
            id="customerName"
            className={styles.input}
            autoComplete="name"
            value={input.customerName}
            onChange={set('customerName')}
            aria-invalid={Boolean(errors.customerName)}
            aria-describedby={describedBy('customerName')}
          />
          {fieldError('customerName')}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="phone">
            {t('phone')}
          </label>
          <input
            id="phone"
            className={styles.input}
            type="tel"
            autoComplete="tel"
            placeholder="077 123 4567"
            value={input.phone}
            onChange={set('phone')}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={describedBy('phone')}
          />
          {fieldError('phone')}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="vehiclePlate">
            {t('vehiclePlate')}
          </label>
          <input
            id="vehiclePlate"
            className={styles.input}
            placeholder="CAB-4821"
            value={input.vehiclePlate}
            onChange={set('vehiclePlate')}
            aria-invalid={Boolean(errors.vehiclePlate)}
            aria-describedby={describedBy('vehiclePlate')}
          />
          {fieldError('vehiclePlate')}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="vehicleModel">
            {t('vehicleModel')} <span className={styles.hint}>({t('optional')})</span>
          </label>
          <input
            id="vehicleModel"
            className={styles.input}
            placeholder="Toyota Corolla"
            value={input.vehicleModel}
            onChange={set('vehicleModel')}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="date">
            {t('date')}
          </label>
          <input
            id="date"
            className={styles.input}
            type="date"
            min={minDate}
            value={input.date}
            onChange={set('date')}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={describedBy('date')}
          />
          <p className={styles.hint}>{garage.openingHours}</p>
          {fieldError('date')}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="timeSlot">
            {t('timeSlot')}
          </label>
          <select
            id="timeSlot"
            className={styles.select}
            value={input.timeSlot}
            onChange={set('timeSlot')}
            aria-invalid={Boolean(errors.timeSlot)}
            aria-describedby={describedBy('timeSlot')}
          >
            {garage.booking.timeSlots.map((slot) => {
              const full =
                bookings !== null && isSlotFull(bookings, input.date, slot);
              return (
                <option key={slot} value={slot} disabled={full}>
                  {slot}
                  {full ? ` — ${t('full')}` : ''}
                </option>
              );
            })}
          </select>
          {fieldError('timeSlot')}
        </div>

        <div className={`${styles.field} ${styles.fullWidth}`}>
          <label className={styles.label} htmlFor="notes">
            {t('notesLabel')}{' '}
            <span className={styles.hint}>({t('optional')})</span>
          </label>
          <textarea
            id="notes"
            className={styles.textarea}
            maxLength={500}
            placeholder={t('notesPlaceholder')}
            value={input.notes}
            onChange={set('notes')}
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={describedBy('notes')}
          />
          {fieldError('notes')}
        </div>

        <div className={`${styles.field} ${styles.fullWidth}`}>
          <label className={styles.label} htmlFor="privacyConsent">
            <input
              id="privacyConsent"
              type="checkbox"
              checked={input.privacyConsent}
              onChange={set('privacyConsent')}
              aria-invalid={Boolean(errors.privacyConsent)}
              aria-describedby={describedBy('privacyConsent')}
            />{' '}
            {t('privacyConsentText')}{' '}
            <PrivacyAgreementButton
              audience="customer"
              label={t('customerPrivacyAgreement')}
              acceptLabel={t('iAccept')}
              onAccept={() => {
                setInput((prev) => ({ ...prev, privacyConsent: true }));
                setErrors((prev) => ({ ...prev, privacyConsent: undefined }));
              }}
            />. {t('noSellNoAccount')}
          </label>
          {fieldError('privacyConsent')}
        </div>

        <div className={`${styles.field} ${styles.fullWidth}`}>
          <label className={styles.label} htmlFor="marketingOptIn">
            <input
              id="marketingOptIn"
              type="checkbox"
              checked={input.marketingOptIn}
              onChange={set('marketingOptIn')}
            />{' '}
            {t('marketingOptIn')}
          </label>
        </div>

        {service ? (
          <div className={`${styles.summary} ${styles.fullWidth}`}>
            <strong>{service.name}</strong> — {service.description}
            <br />
            {formatPrice(service.priceLkr)} · about{' '}
            {formatDuration(service.durationMinutes)}. Final quote is
            confirmed by the garage before work begins. Pay at the garage;
            no online payment in this demo.
          </div>
        ) : null}

        <div className={`${styles.actions} ${styles.fullWidth}`}>
          <button type="submit" className={styles.primary} disabled={submitting}>
            {submitting ? t('requesting') : t('requestBooking')}
          </button>
          <Link href="/services" className={styles.secondary}>
            {t('compareServices')}
          </Link>
        </div>
      </form>
    </>
  );
}
