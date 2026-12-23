'use client';

import {
  createContext, useCallback, useContext, useEffect, useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_LOCALE, loadLocale, saveLocale, t,
  type Locale, type MessageKey,
} from '@/lib/i18n';

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey) => string;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key) => t(DEFAULT_LOCALE, key),
});

/**
 * Hydration-safe locale state: the first render is always
 * DEFAULT_LOCALE, identical to the server HTML. The stored locale is
 * applied in an effect after mount, so server/client text can never
 * mismatch during hydration.
 */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    const apply = (next: Locale) => {
      setLocaleState(next);
      document.documentElement.lang = next;
    };
    apply(loadLocale());
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<Locale>).detail;
      if (detail === 'en' || detail === 'si') apply(detail);
    };
    window.addEventListener('garage-locale-changed', onChange);
    return () => window.removeEventListener('garage-locale-changed', onChange);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    saveLocale(next);
  }, []);

  return (
    <LocaleContext.Provider
      value={{ locale, setLocale, t: (key) => t(locale, key) }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
