import Link from 'next/link';
import { garage } from '@/config/garage';
import { Reveal } from '@/components/reveal';
import styles from './home.module.css';

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return `${hours % 1 === 0 ? hours : hours.toFixed(1)} hrs`;
}

const marqueeItems = garage.services.map((s) => s.name);

export default function Home() {
  return (
    <main>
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
            {garage.tagline} Book online in under a minute, track your
            vehicle in real time, and collect it when we say it is ready.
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
                  {garage.currency} {service.priceLkr.toLocaleString()}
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
            <h2 className={styles.sectionTitle}>Why us</h2>
          </div>
        </Reveal>
        <div className={styles.stats}>
          <Reveal><div><p className={styles.statValue}>12<em>+</em></p><p className={styles.statLabel}>Years on the road in Colombo</p></div></Reveal>
          <Reveal delay={80}><div><p className={styles.statValue}>4.9<em>★</em></p><p className={styles.statLabel}>Average customer rating</p></div></Reveal>
          <Reveal delay={160}><div><p className={styles.statValue}>60<em>s</em></p><p className={styles.statLabel}>To book a service online</p></div></Reveal>
          <Reveal delay={240}><div><p className={styles.statValue}>24<em>/7</em></p><p className={styles.statLabel}>Breakdown towing in the city</p></div></Reveal>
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
        </div>
      </section>
    </main>
  );
}