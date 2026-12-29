'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import styles from './auto-line-art.module.css';

/** Animated 3D-looking automobile blueprint background.
 * Full-page, fixed behind every section. Layered SVG depths move at
 * different speeds on scroll (parallax + slight tilt), gear/wheels
 * rotate with scroll progress, and a soft glow pulse travels along
 * the lines while idle. Decorative only: aria-hidden, pointer-events
 * none, transform/opacity/stroke-dashoffset animation, rAF-throttled
 * passive scroll, paused when the tab is hidden, static under
 * prefers-reduced-motion, lighter on mobile, hidden in print. */
export function AutoLineArt() {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const calm = pathname?.startsWith('/staff') || pathname === '/login';

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.setProperty('--scroll', progress.toFixed(4));
      el.style.setProperty('--scroll-px', `${Math.round(window.scrollY)}px`);
    };
    const onScroll = () => {
      if (!ticking && !document.hidden) {
        ticking = true;
        raf = requestAnimationFrame(update);
      }
    };
    const onVisibility = () => {
      el.classList.toggle(styles.paused, document.hidden);
      if (!document.hidden) onScroll();
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const drops = Array.from({ length: 70 }, (_, i) => {
    const x = ((i * 173) % 1200) + ((i * 37) % 40);
    const y = ((i * 269) % 800) + ((i * 53) % 30);
    const r = 1.4 + ((i * 29) % 10) / 3.2;
    return { x, y, r, o: 0.18 + ((i * 17) % 10) / 22, streak: i % 11 === 0 };
  });
  return (
    <div ref={ref} className={`${styles.wrap} ${calm ? styles.calm : ''}`} aria-hidden="true">
      <div className={styles.atmosphere} />
      <div className={`${styles.bokeh} ${styles.bokehA}`} />
      <div className={`${styles.bokeh} ${styles.bokehB}`} />
      <div className={`${styles.bokeh} ${styles.bokehC}`} />
      <div className={`${styles.bokeh} ${styles.bokehD}`} />
      <div className={styles.ghost}>KV</div>
      <svg className={styles.rain} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" focusable="false">
        {drops.map((d, i) => (
          <g key={i} opacity={d.o}>
            <circle cx={d.x} cy={d.y} r={d.r} fill="rgba(190,220,248,.5)" />
            <circle cx={d.x - d.r * .35} cy={d.y - d.r * .35} r={d.r * .32} fill="rgba(255,255,255,.85)" />
            {d.streak ? <path d={`M${d.x} ${d.y + d.r} q2 26 -2 52`} stroke="rgba(190,220,248,.45)" fill="none" strokeWidth="1.4" /> : null}
          </g>
        ))}
      </svg>
      {/* back layer: blueprint grid + gear */}
      <svg className={`${styles.layer} ${styles.back}`} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1">
          {Array.from({ length: 13 }, (_, i) => <line key={`v${i}`} x1={i * 100} y1="0" x2={i * 100} y2="800" opacity="0.3" />)}
          {Array.from({ length: 9 }, (_, i) => <line key={`h${i}`} x1="0" y1={i * 100} x2="1200" y2={i * 100} opacity="0.3" />)}
          <g className={styles.gear}>
            <circle cx="1020" cy="170" r="86" /><circle cx="1020" cy="170" r="36" />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i * Math.PI) / 4;
              return <line key={i} x1={1020 + 86 * Math.cos(a)} y1={170 + 86 * Math.sin(a)} x2={1020 + 112 * Math.cos(a)} y2={170 + 112 * Math.sin(a)} />;
            })}
          </g>
          <circle cx="150" cy="640" r="70" opacity="0.7" /><circle cx="150" cy="640" r="30" opacity="0.7" />
        </g>
      </svg>
      {/* mid layer: car silhouette with travelling glow */}
      <svg className={`${styles.layer} ${styles.mid}`} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1.6">
          <path className={styles.glowLine} d="M120 560 C180 550 230 544 300 538 L390 458 C420 432 470 420 545 418 L760 418 C835 420 885 444 940 492 L1010 530 C1060 538 1090 548 1100 560 L1096 592 C1094 604 1084 610 1068 610 L990 610 A78 78 0 0 0 834 610 L430 610 A78 78 0 0 0 274 610 L150 610 C132 610 122 602 120 588 Z" />
          <path d="M410 530 L490 452 L620 448 L620 530 M650 448 L760 450 C820 454 868 482 912 530 L650 530" opacity="0.85" />
          <path d="M300 538 L940 538 M620 448 L620 610" opacity="0.55" />
          <path className={styles.drawLine} d="M120 560 C300 470 520 430 760 440 C920 447 1030 500 1100 560" opacity="0.8" />
        </g>
      </svg>
      {/* front layer: wheels + road */}
      <svg className={`${styles.layer} ${styles.front}`} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1.6">
          {[352, 912].map((cx) => (
            <g key={cx} className={styles.wheel} style={{ transformOrigin: `${cx}px 610px` }}>
              <circle cx={cx} cy="610" r="62" /><circle cx={cx} cy="610" r="34" /><circle cx={cx} cy="610" r="8" />
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <line key={a} x1={cx} y1="610" x2={cx + 34 * Math.cos((a * Math.PI) / 180)} y2={610 + 34 * Math.sin((a * Math.PI) / 180)} />
              ))}
            </g>
          ))}
          <path className={styles.road} d="M0 700 H1200" strokeDasharray="42 30" />
          <path d="M0 736 H1200" opacity="0.55" />
          <path d="M0 664 H1200" opacity="0.35" />
        </g>
      </svg>
      <div className={styles.grain} />
      <div className={styles.vignette} />
    </div>
  );
}
