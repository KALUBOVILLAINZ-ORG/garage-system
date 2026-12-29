'use client';
import { useEffect, useState } from 'react';
import styles from './brand-loader.module.css';
/** Brief non-blocking brand intro. Never gates content: renders after
 * mount only, max ~900ms, skipped for reduced-motion and repeat
 * session visits, pointer-events none, content usable underneath. */
export function BrandLoader() {
  const [phase, setPhase] = useState<'hidden'|'show'|'leave'>('hidden');
  useEffect(() => {
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (sessionStorage.getItem('kv-loader-seen')) return;
      sessionStorage.setItem('kv-loader-seen', '1');
    } catch { return; }
    const show = setTimeout(() => setPhase('show'), 0);
    const leave = setTimeout(() => setPhase('leave'), 620);
    const hide = setTimeout(() => setPhase('hidden'), 920);
    return () => { clearTimeout(show); clearTimeout(leave); clearTimeout(hide); };
  }, []);
  if (phase === 'hidden') return null;
  return (
    <div className={`${styles.wrap} ${phase === 'leave' ? styles.leave : ''}`} aria-hidden="true">
      <div className={styles.mark}>KV</div>
      <div className={styles.word}>KV AUTO CARE</div>
      <div className={styles.track}><span className={styles.bar} /></div>
    </div>
  );
}
