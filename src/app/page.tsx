import Link from 'next/link';
import { garage } from '@/config/garage';
import styles from './home.module.css';

export default function Home() {
  return (
    <main>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>{garage.name} — Colombo</p>
        <h1 className={styles.title}>
          Precision
          <br />
          <em>care for</em>
          <br />
          every drive
        </h1>
        <p className={styles.lede}>
          {garage.tagline} Book online in under a minute, track your
          vehicle in real time, and collect it when we say it is ready.
        </p>
        <div className={styles.actions}>
          <Link href="/book" className={styles.primary}>
            Book a service
          </Link>
          <Link href="/services" className={styles.secondary}>
            Explore services
          </Link>
        </div>
        <div className={styles.meta}>
          <span>{garage.openingHours}</span>
          <span>{garage.phone}</span>
          <span>{garage.address}</span>
        </div>
      </section>
    </main>
  );
}