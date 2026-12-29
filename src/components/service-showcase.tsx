'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { garage } from '@/config/garage';
import { formatDuration, formatPrice } from '@/lib/format';
import { useLocale } from '@/components/locale-provider';
import { SERVICE_MESSAGE_KEYS } from '@/lib/i18n';
import styles from './service-showcase.module.css';

const HUES = [212, 190, 168, 262, 18];
/** JB-style pinned scroll showcase: scrolling swaps the featured
 * service with crossfading visual + copy, progress rail and clickable
 * numbered stages. Mobile/reduced-motion: tabs, no pin. */
export function ServiceShowcase() {
  const { t } = useLocale();
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const services = garage.services;
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(min-width: 900px)').matches) return;
    let raf = 0, ticking = false;
    const update = () => {
      ticking = false;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      if (total <= 0) return;
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      el.style.setProperty('--show-progress', progress.toFixed(4));
      setActive(Math.min(services.length - 1, Math.floor(progress * services.length)));
    };
    const onScroll = () => { if (!ticking && !document.hidden) { ticking = true; raf = requestAnimationFrame(update); } };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); };
  }, [services.length]);
  const go = (i: number) => {
    setActive(i);
    const el = wrapRef.current;
    if (el && window.matchMedia('(min-width: 900px)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const total = el.offsetHeight - window.innerHeight;
      const top = el.getBoundingClientRect().top + window.scrollY + (total * (i + 0.5)) / services.length;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };
  const s = services[active];
  const keys = SERVICE_MESSAGE_KEYS[s.id];
  const name = keys ? t(keys.name) : s.name;
  const desc = keys ? t(keys.desc) : s.description;
  return (
    <div ref={wrapRef} className={styles.wrap}>
      <div className={styles.sticky}>
        <div className={styles.head}>
          <span className={styles.index}>01</span>
          <h2 className={styles.title}>{t('services')}</h2>
        </div>
        <div className={styles.stage}>
          <div className={styles.visual} key={s.id} style={{ ['--hue' as string]: HUES[active % HUES.length] }} aria-hidden="true">
            <span className={styles.ghostNum}>{String(active + 1).padStart(2, '0')}</span>
            <svg viewBox="0 0 600 360" className={styles.carSvg} focusable="false">
              <g fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M60 250 C110 242 150 238 205 232 L275 168 C300 146 340 138 400 136 L470 138 C520 142 552 168 570 205" opacity=".9"/>
                <circle cx="175" cy="258" r="42"/><circle cx="175" cy="258" r="18"/>
                <circle cx="470" cy="258" r="42"/><circle cx="470" cy="258" r="18"/>
                <path d="M40 306 H580" strokeDasharray="34 24" opacity=".6"/>
                <circle cx="500" cy="80" r="34" opacity=".5"/><circle cx="500" cy="80" r="14" opacity=".5"/>
              </g>
            </svg>
            <span className={styles.visualLabel}>{name}</span>
          </div>
          <div className={styles.copy} key={`c-${s.id}`} aria-live="polite">
            <p className={styles.eyebrow}>{String(active + 1).padStart(2, '0')} / {String(services.length).padStart(2, '0')}</p>
            <h3 className={styles.serviceName}>{name}</h3>
            <p className={styles.desc}>{desc}</p>
            <p className={styles.meta}>
              <strong>{formatPrice(s.priceLkr)}</strong>
              <span>{s.bookableOnline ? formatDuration(s.durationMinutes) : t('byConsultation')}</span>
            </p>
            <Link href={s.bookableOnline ? `/book?service=${s.id}` : '/services'} className={styles.cta}>
              {s.bookableOnline ? t('bookService') : t('exploreServices')}
            </Link>
          </div>
        </div>
        <div className={styles.rail} role="tablist" aria-label={t('services')}>
          <span className={styles.railFill} aria-hidden="true" />
          {services.map((svc, i) => (
            <button key={svc.id} type="button" role="tab" aria-selected={i === active}
              className={`${styles.step} ${i === active ? styles.stepActive : ''}`}
              onClick={() => go(i)}>
              {String(i + 1).padStart(2, '0')}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
