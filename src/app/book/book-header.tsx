'use client';
import { garage } from '@/config/garage';
import { useLocale } from '@/components/locale-provider';
import styles from '../app.module.css';

export function BookHeader() {
  const { t } = useLocale();
  return (
    <>
      <p className={styles.eyebrow}>{garage.name}</p>
      <h1 className={styles.title}>{t('bookTitle')}</h1>
      <p className={styles.lede}>{t('bookLede')}</p>
      {garage.isDemo ? <p className={styles.demoNote}>{t('demoNote')}</p> : null}
    </>
  );
}
