'use client';
import { garage } from '@/config/garage';
import { useLocale } from '@/components/locale-provider';
import styles from '../app.module.css';

export function PortalHeader() {
  const { t } = useLocale();
  return (
    <>
      <p className={styles.eyebrow}>{garage.name} · {t('portal')}</p>
      <h1 className={styles.title}>{t('portal')}</h1>
      <p className={styles.lede}>{t('portalLede')}</p>
    </>
  );
}
