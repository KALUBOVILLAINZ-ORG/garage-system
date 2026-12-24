'use client';
import { PrivacyAgreementButton } from '@/components/privacy-agreement-dialog';
import { useLocale } from '@/components/locale-provider';
import styles from '../app.module.css';

export function PrivacyActions() {
  const { t } = useLocale();
  return (
    <div className={styles.actions}>
      <PrivacyAgreementButton
        audience="customer"
        label={t('readCustomerAgreement')}
        className={styles.primary}
      />
    </div>
  );
}
