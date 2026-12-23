import type { Metadata } from 'next';
import Link from 'next/link';
import { garage } from '@/config/garage';
import { formatDuration, formatPrice } from '@/lib/format';
import styles from '../app.module.css';

export const metadata: Metadata = {
  title: `Services · ${garage.name}`,
  description: `Services, guide prices and durations at ${garage.name}.`,
};

export default function ServicesPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name}</p>
      <h1 className={styles.title}>Services</h1>
      <p className={styles.lede}>
        Guide prices for our standard services. The final quote is always
        confirmed with you before work begins.
      </p>
      {garage.isDemo ? (
        <p className={styles.demoNote}>
          Demo catalogue: services and prices come from the garage preset in{' '}
          <code>src/config/garage.ts</code> and are not a real garage&apos;s
          price list.
        </p>
      ) : null}

      <div className={styles.grid}>
        {garage.services.map((service) => (
          <article key={service.id} className={styles.card}>
            <h2 className={styles.cardTitle}>{service.name}</h2>
            <p className={styles.cardText}>{service.description}</p>
            <div className={styles.cardMeta}>
              <span className={styles.price}>{formatPrice(service.priceLkr)}</span>
              <span>
                {service.bookableOnline
                  ? `About ${formatDuration(service.durationMinutes)}`
                  : 'Quoted after inspection'}
              </span>
            </div>
            <div className={styles.actions}>
              {service.bookableOnline ? (
                <Link
                  href={`/book?service=${service.id}`}
                  className={styles.primary}
                  aria-label={`Book ${service.name}`}
                >
                  Book this service
                </Link>
              ) : (
                <a
                  href={`tel:${garage.phone.replace(/\s/g, '')}`}
                  className={styles.secondary}
                  aria-label={`Call to arrange a ${service.name} consultation`}
                >
                  Call for a consultation
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
