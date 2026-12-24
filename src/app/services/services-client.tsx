'use client';

import Link from 'next/link';
import { garage } from '@/config/garage';
import { formatDuration, formatPrice } from '@/lib/format';
import { useLocale } from '@/components/locale-provider';
import { SERVICE_MESSAGE_KEYS } from '@/lib/i18n';
import styles from '../app.module.css';

export function ServicesClient() {
  const { t } = useLocale();
  const sName=(id:string,fb:string)=>{const k=SERVICE_MESSAGE_KEYS[id];return k?t(k.name):fb;};
  const sDesc=(id:string,fb:string)=>{const k=SERVICE_MESSAGE_KEYS[id];return k?t(k.desc):fb;};
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name}</p>
      <h1 className={styles.title}>{t('services')}</h1>
      <p className={styles.lede}>
        {t('servicesLede')}
      </p>
      {garage.isDemo ? (
        <p className={styles.demoNote}>
          {t('demoCatalogue')}
        </p>
      ) : null}

      <div className={styles.grid}>
        {garage.services.map((service) => (
          <article key={service.id} className={styles.card}>
            <h2 className={styles.cardTitle}>{sName(service.id, service.name)}</h2>
            <p className={styles.cardText}>{sDesc(service.id, service.description)}</p>
            <div className={styles.cardMeta}>
              <span className={styles.price}>{formatPrice(service.priceLkr)}</span>
              <span>
                {service.bookableOnline
                  ? `${t('about')} ${formatDuration(service.durationMinutes)}`
                  : t('quotedAfterInspection')}
              </span>
            </div>
            <div className={styles.actions}>
              {service.bookableOnline ? (
                <Link
                  href={`/book?service=${service.id}`}
                  className={styles.primary}
                  aria-label={`${t('book')} ${sName(service.id, service.name)}`}
                >
                  {t('bookThisService')}
                </Link>
              ) : (
                <a
                  href={`tel:${garage.phone.replace(/\s/g, '')}`}
                  className={styles.secondary}
                  aria-label={`${t('callConsultation')} — ${sName(service.id, service.name)}`}
                >
                  {t('callConsultation')}
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
