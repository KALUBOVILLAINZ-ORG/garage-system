'use client';

import { useEffect } from 'react';

export function ServiceWorker() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') {
      // Dev chunk names are stable, so a cached shell from an older
      // build can hydrate against new server HTML and mismatch.
      // Never run the service worker in development, and clear any
      // registration/cache left by an earlier session.
      navigator.serviceWorker.getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => undefined);
      if ('caches' in window) {
        caches.keys()
          .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
          .catch(() => undefined);
      }
      return;
    }
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Offline shell is progressive enhancement; app works without it.
    });
  }, []);
  return null;
}
