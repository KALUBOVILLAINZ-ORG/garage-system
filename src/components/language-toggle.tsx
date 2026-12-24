'use client';

import { LOCALES } from '@/lib/i18n';
import { useLocale } from './locale-provider';
import styles from './language-toggle.module.css';

/**
 * Segmented EN | සිංහල toggle. Real buttons (keyboard accessible,
 * aria-pressed active state), persisted via LocaleProvider. First
 * render is the default locale, matching server HTML.
 */
export function LanguageToggle() {
  const { locale, setLocale, t } = useLocale();
  return (
    <div className={styles.toggle} role="group" aria-label={t('language')}>
      {LOCALES.map((option) => {
        const active = locale === option.id;
        return (
          <button
            key={option.id}
            type="button"
            className={active ? styles.active : styles.option}
            aria-pressed={active}
            aria-label={option.id === 'en' ? t('english') : t('sinhala')}
            lang={option.id}
            onClick={() => setLocale(option.id)}
          >
            {option.short}
          </button>
        );
      })}
    </div>
  );
}
