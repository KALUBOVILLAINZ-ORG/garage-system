'use client';
import { useEffect, useRef, useState } from 'react';
import styles from './blur-words.module.css';
/** Kocoro-style blur->focus word reveal, once, on view. */
export function BlurWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { const id = requestAnimationFrame(() => setSeen(true)); return () => cancelAnimationFrame(id); }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <p ref={ref} className={`${styles.wrap} ${seen ? styles.seen : ''} ${className ?? ''}`} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden="true" className={styles.word} style={{ transitionDelay: `${i * 55}ms` }}>{w}&nbsp;</span>
      ))}
    </p>
  );
}
