'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { garage } from '@/config/garage';
import {
  PRIVACY_AGREEMENTS, type PrivacyAudience,
} from '@/lib/privacy-agreements';
import styles from './privacy-agreement-dialog.module.css';
import { useLocale } from './locale-provider';

export type ControllerDetails = {
  controllerName: string;
  controllerAddress: string;
  dpoName: string;
  dpoEmail: string;
  dpoPhone: string;
};

type DialogProps = {
  audience: PrivacyAudience;
  open: boolean;
  onClose: () => void;
  /** When set, an accept/acknowledge button is shown. May be async;
   * the dialog closes only after it succeeds. */
  onAccept?: () => void | Promise<void>;
  acceptLabel?: string;
  /** Mandatory acknowledgement: Esc/backdrop/close are disabled. */
  mandatory?: boolean;
  /** Optional escape action (e.g. sign out) shown even when mandatory. */
  onDecline?: () => void | Promise<void>;
  declineLabel?: string;
  controller?: ControllerDetails;
};

/**
 * Accessible privacy-agreement modal. Uses the native <dialog> element
 * with showModal(), which provides focus trapping, Esc handling and
 * inert background; aria-modal/labelledby/describedby are set
 * explicitly. Content scrolls inside the dialog. The dialog is
 * portalled to document.body after mount and renders nothing on the
 * server, so trigger buttons may sit inside paragraph/label text without
 * invalid block-in-paragraph nesting or hydration mismatches.
 */
export function PrivacyAgreementDialog({
  audience, open, onClose, onAccept, acceptLabel, mandatory = false,
  onDecline, declineLabel, controller,
}: DialogProps) {
  const { t, locale } = useLocale();
  const agreement = PRIVACY_AGREEMENTS[audience];
  const dialogRef = useRef<HTMLDialogElement>(null);
  const acceptRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId();
  const introId = useId();
  const details = controller ?? garage.privacy;
  const mounted = useSyncExternalStore(
    () => () => {}, () => true, () => false,
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setError('');
      dialog.showModal();
      (acceptRef.current ?? closeRef.current)?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, mounted]);

  const handleAccept = async () => {
    if (!onAccept) { onClose(); return; }
    setBusy(true); setError('');
    try {
      await onAccept();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record your acknowledgement. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={introId}
      onCancel={(event) => {
        // Esc key: native dialog fires cancel before closing.
        if (mandatory || busy) event.preventDefault();
        else onClose();
      }}
      onClick={(event) => {
        // Backdrop click (target is the dialog element itself).
        if (!mandatory && !busy && event.target === dialogRef.current) onClose();
      }}
    >
      <div className={styles.header}>
        <p className={styles.eyebrow}>
          {garage.name} · {audience === 'customer' ? 'Customers' : 'Staff only'}
        </p>
        <h2 id={titleId} className={styles.title}>{agreement.title}</h2>
        <p className={styles.meta}>Version {agreement.version}</p>
      </div>
      <div className={styles.body} tabIndex={0} aria-label={`${agreement.title} text`}>
        <p id={introId}>{agreement.intro}</p>
        <section>
          <h3>{locale === 'si' ? 'පාලකයා / පෞද්ගලිකත්ව සම්බන්ධතාව' : 'Controller / privacy contact'}</h3>
          <p>
            Data controller: {details.controllerName}, {details.controllerAddress}.
            Privacy contact / Data Protection Officer: {details.dpoName},{' '}
            {details.dpoEmail}, {details.dpoPhone}.
          </p>
          <p className={styles.placeholderNote}>
            Placeholders must be replaced with the legal entity and DPO
            details before launch. This agreement is an engineering draft,
            not legal advice; qualified Sri Lankan legal review is required.
          </p>
        </section>
        {agreement.sections.map((section) => (
          <section key={section.heading}>
            <h3>
              {locale === 'si' && section.headingSi ? (
                <span lang="si">{section.headingSi}</span>
              ) : section.heading}
              {locale !== 'si' && section.headingSi ? (
                <span className={styles.siHeading} lang="si"> · {section.headingSi}</span>
              ) : null}
            </h3>
            {section.body.map((paragraph) => (
              <p key={paragraph.slice(0, 48)}>{paragraph}</p>
            ))}
          </section>
        ))}
        {audience === 'customer' ? (
          <p className={styles.placeholderNote}>
            Sinhala headings are a foundation only and need native-speaker
            review before launch.
          </p>
        ) : null}
      </div>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <div className={styles.footer}>
        {!mandatory ? (
          <button ref={closeRef} type="button" className={styles.secondary}
            onClick={onClose} disabled={busy}>
            {t('close')}
          </button>
        ) : onDecline ? (
          <button ref={closeRef} type="button" className={styles.secondary}
            onClick={() => { void onDecline(); }} disabled={busy}>
            {declineLabel ?? t('close')}
          </button>
        ) : null}
        {onAccept ? (
          <button ref={acceptRef} type="button" className={styles.primary}
            onClick={handleAccept} disabled={busy}>
            {busy ? t('recording') : (acceptLabel ?? t('iAccept'))}
          </button>
        ) : (
          <button ref={acceptRef} type="button" className={styles.primary}
            onClick={onClose} disabled={busy}>
            {t('iUnderstand')}
          </button>
        )}
      </div>
    </dialog>,
    document.body,
  );
}

type ButtonProps = {
  audience: PrivacyAudience;
  label: string;
  className?: string;
  onAccept?: () => void | Promise<void>;
  acceptLabel?: string;
  controller?: ControllerDetails;
};

/** Trigger button + dialog, for a single audience entry point. */
export function PrivacyAgreementButton({
  audience, label, className, onAccept, acceptLabel, controller,
}: ButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className ?? styles.linkButton}
        onClick={(event) => { event.preventDefault(); event.stopPropagation(); setOpen(true); }} aria-haspopup="dialog">
        {label}
      </button>
      <PrivacyAgreementDialog
        audience={audience}
        open={open}
        onClose={() => setOpen(false)}
        onAccept={onAccept}
        acceptLabel={acceptLabel}
        controller={controller}
      />
    </>
  );
}
