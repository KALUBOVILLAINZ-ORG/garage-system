'use client';

import type { ReactNode } from 'react';
import {
  STATUS_FLOW,
  STATUS_LABELS,
  serviceById,
  type Booking,
} from '@/lib/bookings';
import { formatDate, formatDuration, formatPrice } from '@/lib/format';
import styles from '@/app/app.module.css';
import { useLocale } from './locale-provider';
import { SERVICE_MESSAGE_KEYS, STATUS_MESSAGE_KEYS } from '@/lib/i18n';

export function StatusBadge({ booking }: { booking: Booking }) {
  const { t } = useLocale();
  const tone =
    booking.status === 'ready' || booking.status === 'completed'
      ? styles.badgeReady
      : booking.status === 'cancelled'
        ? styles.badgeMuted
        : styles.badgeActive;
  return (
    <span className={`${styles.badge} ${tone}`}>
      {STATUS_MESSAGE_KEYS[booking.status] ? t(STATUS_MESSAGE_KEYS[booking.status]) : STATUS_LABELS[booking.status]}
    </span>
  );
}

export function BookingCard({
  booking,
  showTimeline = false,
  children,
}: {
  booking: Booking;
  showTimeline?: boolean;
  children?: ReactNode;
}) {
  const { t } = useLocale();
  const service = serviceById(booking.serviceId);
  const currentIndex = STATUS_FLOW.indexOf(booking.status);

  return (
    <article className={styles.card}>
      <div className={styles.bookingHead}>
        <div>
          <h3 className={styles.cardTitle}>{service && SERVICE_MESSAGE_KEYS[service.id] ? t(SERVICE_MESSAGE_KEYS[service.id].name) : (service?.name ?? booking.serviceId)}</h3>
          <p className={styles.reference}>
            {booking.reference}
            {booking.source === 'seed' ? ' · demo booking' : ''}
          </p>
        </div>
        <StatusBadge booking={booking} />
      </div>

      <div className={styles.cardMeta}>
        <span>
          {booking.customerName} · {booking.phone}
        </span>
        <span>
          {booking.vehiclePlate}
          {booking.vehicleModel ? ` · ${booking.vehicleModel}` : ''}
        </span>
        <span>
          {formatDate(booking.date)} · {booking.timeSlot}
        </span>
        {service ? (
          <span>
            <span className={styles.price}>{formatPrice(service.priceLkr)}</span>
            {' · '}
            {formatDuration(service.durationMinutes)} estimated
          </span>
        ) : null}
      </div>

      {booking.notes ? <p className={styles.cardText}>“{booking.notes}”</p> : null}

      {showTimeline && booking.status !== 'cancelled' ? (
        <ol className={styles.timeline} aria-label="Job progress">
          {STATUS_FLOW.map((status, index) => (
            <li
              key={status}
              className={
                index < currentIndex
                  ? styles.done
                  : index === currentIndex
                    ? styles.current
                    : undefined
              }
              aria-current={index === currentIndex ? 'step' : undefined}
            >
              {STATUS_MESSAGE_KEYS[status] ? t(STATUS_MESSAGE_KEYS[status]) : STATUS_LABELS[status]}
            </li>
          ))}
        </ol>
      ) : null}

      {children}
    </article>
  );
}
