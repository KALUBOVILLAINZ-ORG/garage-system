'use client';
import { useEffect, useState } from 'react';
import styles from './brand-loader.module.css';
/** Brand intro morph: KALUBOVILLAINZ appears, then contracts within
 * milliseconds — K and V converge while the middle letters fade and
 * slide out — and AUTO CARE reveals behind KV before the page shows.
 * Brief and non-blocking: renders after mount only, pointer-events
 * none, skipped for reduced-motion and repeat session visits. */
const WORD = 'KALUBOVILLAINZ';
export function BrandLoader() {
  const [phase, setPhase] = useState<'hidden' | 'show' | 'leave'>('hidden');
  useEffect(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (sessionStorage.getItem('kv-loader-seen')) return;
      sessionStorage.setItem('kv-loader-seen', '1');
    } catch { return; }
    const show = setTimeout(() => setPhase('show'), 0);
    const leave = setTimeout(() => setPhase('leave'), 1280);
    const hide = setTimeout(() => setPhase('hidden'), 1580);
    return () => { clearTimeout(show); clearTimeout(leave); clearTimeout(hide); };
  }, []);
  if (phase === 'hidden') return null;
  return (
    <div className={`${styles.wrap} ${phase === 'leave' ? styles.leave : ''}`} aria-hidden="true">
      <div className={styles.stage}>
        <span className={styles.autoCare}>AUTO CARE</span>
        <span className={styles.word}>
          {WORD.split('').map((ch, i) => {
            const keep = ch === 'K' || ch === 'V';
            return (
              <span key={i} className={keep ? styles.keep : styles.mid}
                style={{ animationDelay: keep ? '0ms' : `${380 + i * 18}ms` }}>
                {ch}
              </span>
            );
          })}
        </span>
      </div>
      <div className={styles.track}><span className={styles.bar} /></div>
    </div>
  );
}
