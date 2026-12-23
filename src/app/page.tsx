import Link from 'next/link';
import { garage } from '@/config/garage';
import { Reveal } from '@/components/reveal';
import { formatDuration, formatPrice } from '@/lib/format';
import styles from './home.module.css';

const marqueeItems = garage.services.map((s) => s.name);

export default function Home() {
  return (
    <main id="main-content">
      <section className={styles.hero}>
        <Reveal>
          <p className={styles.eyebrow}>{garage.name} — Colombo</p>
          <h1 className={styles.title}>
            Precision
            <br />
            <em>care for</em>
            <br />
            every drive
          </h1>
        </Reveal>
        <Reveal delay={120}>
          <p className={styles.lede}>
            {garage.tagline} Book online, track your vehicle through the workshop,
            and collect it when we say it is ready.
          </p>
        </Reveal>
        <Reveal delay={240}>
          <div className={styles.actions}>
            <Link href="/book" className={styles.primary}>
              Book a service
            </Link>
            <Link href="/services" className={styles.secondary}>
              Explore services
            </Link>
          </div>
        </Reveal>
        <Reveal delay={360}>
          <div className={styles.meta}>
            <span>{garage.openingHours}</span>
            <span>{garage.phone}</span>
            <span>{garage.address}</span>
          </div>
        </Reveal>
      </section>
      <section className={styles.section}>
        <Reveal>
          <div className={styles.sectionHead}>
            <span className={styles.sectionIndex}>01</span>
            <h2 className={styles.sectionTitle}>Services</h2>
          </div>
        </Reveal>

        {garage.services.map((service, index) => (
          <Reveal key={service.id} delay={index * 80}>
            <Link
              href={
                service.bookableOnline
                  ? `/book?service=${service.id}`
                  : '/services'
              }
              className={styles.serviceRow}
              aria-label={service.bookableOnline ? `Book ${service.name}` : `View ${service.name} details`}
            >
              <span className={styles.serviceNumber}>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span>
                <span className={styles.serviceName}>{service.name}</span>
                <span className={styles.serviceDesc} style={{ display: 'block' }}>
                  {service.description}
                </span>
              </span>
              <span className={styles.serviceMeta}>
                <span className={styles.servicePrice}>
                  {formatPrice(service.priceLkr)}
                </span>
                <span className={styles.serviceDuration} style={{ display: 'block' }}>
                  {service.bookableOnline
                    ? formatDuration(service.durationMinutes)
                    : 'By consultation'}
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </section>

      <div className={styles.marquee} aria-hidden="true">
        <div className={styles.marqueeTrack}>
          {[...marqueeItems, ...marqueeItems].map((item, i) => (
            <span key={i}>{item}</span>
          ))}
        </div>
      </div>

      <section className={styles.section}>
        <Reveal>
          <div className={styles.sectionHead}>
            <span className={styles.sectionIndex}>02</span>
            <h2 className={styles.sectionTitle}>How it works</h2>
          </div>
        </Reveal>
        <div className={styles.stats}>
          <Reveal><div><p className={styles.statValue}>01</p><p className={styles.statLabel}>Book a service and time online — no payment taken upfront.</p></div></Reveal>
          <Reveal delay={80}><div><p className={styles.statValue}>02</p><p className={styles.statLabel}>We confirm your request and quote before any work begins.</p></div></Reveal>
          <Reveal delay={160}><div><p className={styles.statValue}>03</p><p className={styles.statLabel}>Track your vehicle live in the customer portal.</p></div></Reveal>
          <Reveal delay={240}><div><p className={styles.statValue}>04</p><p className={styles.statLabel}>Collect when it is ready and pay at the garage.</p></div></Reveal>
        </div>
      </section>

      <section className={`${styles.section} ${styles.footerCta}`}>
        <Reveal>
          <h2 className={styles.footerTitle}>
            Ready when<br />you are<em style={{ color: 'var(--brand)', fontStyle: 'normal' }}>.</em>
          </h2>
        </Reveal>
        <Reveal delay={120}>
          <div className={styles.actions}>
            <Link href="/book" className={styles.primary}>Book a service</Link>
            <a href={`tel:${garage.phone.replace(/\s/g, '')}`} className={styles.secondary}>
              Call {garage.phone}
            </a>
          </div>
        </Reveal>
        <div className={styles.footerMeta}>
          <span>© {new Date().getFullYear()} {garage.name}</span>
          <span>{garage.address}</span>
          <span>{garage.openingHours}</span>
          {garage.isDemo ? <span>Demo garage preset</span> : null}
        </div>
      </section>
    </main>
  );
}