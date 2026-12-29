'use client';
import { useEffect, useState, type ComponentType } from 'react';

/** Loads the thin white smoke pointer trail only after the browser
 * is idle, in its own chunk, so it never affects page loading.
 * Skipped entirely for touch pointers and reduced motion. */
export function SmokeTrailLazy() {
  const [Trail, setTrail] = useState<ComponentType | null>(null);

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    const load = () => {
      import('./smoke-trail').then((mod) => {
        if (!cancelled) setTrail(() => mod.SmokeTrail);
      }).catch(() => { /* pointer effect is decorative; ignore */ });
    };
    let idleId: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(load, { timeout: 2500 });
    } else {
      timer = setTimeout(load, 1200);
    }
    return () => {
      cancelled = true;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, []);

  return Trail ? <Trail /> : null;
}
