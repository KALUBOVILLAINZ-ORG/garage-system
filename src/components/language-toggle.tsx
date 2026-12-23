'use client';
import { useEffect, useState } from 'react';
import { LOCALES, loadLocale, saveLocale, t, type Locale } from '@/lib/i18n';

export function LanguageToggle() {
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocale(loadLocale());
  }, []);
  return (
    <label>
      <span className="sr-only">{t(locale, 'language')}</span>
      <select aria-label={t(locale, 'language')} value={locale}
        onChange={(e) => {
          const next = e.target.value as Locale;
          setLocale(next); saveLocale(next);
          document.documentElement.lang = next === 'si' ? 'si' : 'en';
        }}>
        {LOCALES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
      </select>
    </label>
  );
}
