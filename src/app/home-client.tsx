'use client';

import Link from 'next/link';
import { garage } from '@/config/garage';
import { Reveal } from '@/components/reveal';
import { formatDuration, formatPrice } from '@/lib/format';
import styles from './home.module.css';
import { useLocale } from '@/components/locale-provider';
import { SERVICE_MESSAGE_KEYS } from '@/lib/i18n';
import { ServiceShowcase } from '@/components/service-showcase';
import { BlurWords } from '@/components/blur-words';



export function HomeClient() {
  const { t } = useLocale();
  const serviceName=(id:string,fallback:string)=>{const k=SERVICE_MESSAGE_KEYS[id];return k?t(k.name):fallback;};
  const serviceDesc=(id:string,fallback:string)=>{const k=SERVICE_MESSAGE_KEYS[id];return k?t(k.desc):fallback;};
  return (
    <main id="main-content">
      <section className={styles.hero}>
        <span className={styles.heroGhost} aria-hidden="true">KV</span>
        <Reveal>
          <p className={styles.eyebrow}>{garage.name} — Colombo</p>
          <h1 className={styles.title}>
            {t('heroLine1')}
            <br />
            <em>{t('heroLine2')}</em>
            <br />
            {t('heroLine3')}
          </h1>
        </Reveal>
        <Reveal delay={120}>
          <p className={styles.lede}>
            {garage.tagline} {t('heroLede')}
          </p>
        </Reveal>
        <Reveal delay={240}>
          <div className={styles.actions}>
            <Link href="/book" className={styles.primary}>
              {t('bookService')}
            </Link>
            <Link href="/services" className={styles.secondary}>
              {t('exploreServices')}
            </Link>
          </div>
        </Reveal>
        <Reveal delay={360}>
          <div className={styles.meta}>
            <span>{garage.openingHours}</span>
            <span>{garage.phoneDisplay}</span>
            <span>{garage.address}</span>
          </div>
        </Reveal>
      </section>
      <div className={styles.arcWipe} aria-hidden="true" />
      <ServiceShowcase />
      <section className={styles.statement}>
        <span className={styles.sectionIndex}>—</span>
        <BlurWords text="Book online. Track every stage. Collect with confidence." />
      </section>
      <section className={styles.section}>
        <Reveal>
          <div className={styles.sectionHead}>
            <span className={styles.sectionIndex}>01</span>
            <h2 className={styles.sectionTitle}>{t('services')}</h2>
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
              aria-label={service.bookableOnline ? `${t('book')} ${serviceName(service.id, service.name)}` : serviceName(service.id, service.name)}
            >
              <span className={styles.serviceNumber}>
                {String(index + 1).padStart(2, '0')}
              </span>
              <span>
                <span className={styles.serviceName}>{serviceName(service.id, service.name)}</span>
                <span className={styles.serviceDesc} style={{ display: 'block' }}>
                  {serviceDesc(service.id, service.description)}
                </span>
              </span>
              <span className={styles.serviceMeta}>
                <span className={styles.servicePrice}>
                  {formatPrice(service.priceLkr)}
                </span>
                <span className={styles.serviceDuration} style={{ display: 'block' }}>
                  {service.bookableOnline
                    ? formatDuration(service.durationMinutes)
                    : t('byConsultation')}
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </section>

      <div className={styles.marquee} aria-hidden="true">
        <div className={styles.marqueeTrack}>
          {[...garage.services, ...garage.services].map((s, i) => (
            <span key={i}>{serviceName(s.id, s.name)}</span>
          ))}
        </div>
      </div>

      <section className={styles.section}>
        <Reveal>
          <div className={styles.sectionHead}>
            <span className={styles.sectionIndex}>02</span>
            <h2 className={styles.sectionTitle}>{t('howItWorks')}</h2>
          </div>
        </Reveal>
        <div className={styles.stats}>
          <Reveal><div><p className={styles.statValue}>01</p><p className={styles.statLabel}>{t('step1')}</p></div></Reveal>
          <Reveal delay={80}><div><p className={styles.statValue}>02</p><p className={styles.statLabel}>{t('step2')}</p></div></Reveal>
          <Reveal delay={160}><div><p className={styles.statValue}>03</p><p className={styles.statLabel}>{t('step3')}</p></div></Reveal>
          <Reveal delay={240}><div><p className={styles.statValue}>04</p><p className={styles.statLabel}>{t('step4')}</p></div></Reveal>
        </div>
      </section>

      <section className={`${styles.section} ${styles.footerCta}`}>
        <Reveal>
          <h2 className={styles.footerTitle}>
            {t('readyWhenYouAre')}<em style={{ color: 'var(--brand)', fontStyle: 'normal' }}>.</em>
          </h2>
        </Reveal>
        <Reveal delay={120}>
          <div className={styles.actions}>
            <Link href="/book" className={styles.primary}>{t('bookService')}</Link>
            {garage.phoneHref ? (
              <a href={garage.phoneHref} className={styles.secondary}>{t('call')} {garage.phoneDisplay}</a>
            ) : (
              <span className={styles.secondary} aria-disabled="true">{t('call')} {garage.phoneDisplay} · coming soon</span>
            )}
          </div>
        </Reveal>
        <div className={styles.footerMeta}>
          <span>© {new Date().getFullYear()} {garage.companyName} · {garage.name}</span>
          <span>{garage.address}</span>
          <span>{garage.openingHours}</span>
          {garage.isDemo ? <span>{t('demoPreset')}</span> : null}
        </div>
      </section>
    </main>
  );
}