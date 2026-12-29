'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { formatPrice } from '@/lib/format';
import {
  defaultSettings, loadSettings, saveSettings, validateSettings,
  type GarageSettings,
} from '@/lib/settings';
import styles from '../../app.module.css';
import { PrivacyAgreementButton } from '@/components/privacy-agreement-dialog';
import { useLocale } from '@/components/locale-provider';
import { parseSafeJson } from '@/lib/file-security';

export function SettingsClient() {
  const { t } = useLocale();
  const [settings, setSettings] = useState<GarageSettings | null>(null);
  const [message, setMessage] = useState('');
  const [importText, setImportText] = useState('');

  useEffect(() => {
    // Sync from browser demo store (external system).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(loadSettings());
  }, []);
  if (!settings) return <p className={styles.lede}>Loading settings…</p>;

  const set = (patch: Partial<GarageSettings>) =>
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev));

  const onSave = (event: FormEvent) => {
    event.preventDefault();
    const result = validateSettings(settings);
    if (!result.ok) { setMessage(result.error); return; }
    saveSettings(result.settings);
    setMessage('Settings saved in this browser (demo preview). Export JSON to move them to a real deployment config.');
  };

  const onImport = () => {
    try {
      const result = validateSettings(parseSafeJson(importText, 262_144));
      if (!result.ok) { setMessage(`Import rejected: ${result.error}`); return; }
      setSettings(result.settings);
      saveSettings(result.settings);
      setMessage('Settings imported and saved in this browser.');
    } catch {
      setMessage('Import rejected: not valid JSON.');
    }
  };

  const exportJson = JSON.stringify(settings, null, 2);

  return (
    <>
      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>{t('staff')}</h2>
        <div className={styles.hint}>
          <PrivacyAgreementButton audience="staff" label={t('readStaffAgreement')} />
        </div>
      </section>
      {message ? <p className={styles.demoNote} role="status">{message}</p> : null}
      <form className={styles.form} onSubmit={onSave}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-name">Garage name</label>
          <input id="set-name" className={styles.input} value={settings.name}
            onChange={(e) => set({ name: e.target.value })} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-tagline">Tagline</label>
          <input id="set-tagline" className={styles.input} value={settings.tagline}
            onChange={(e) => set({ tagline: e.target.value })} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-phone">Phone</label>
          <input id="set-phone" className={styles.input} value={settings.phone}
            onChange={(e) => set({ phone: e.target.value })} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-address">Address</label>
          <input id="set-address" className={styles.input} value={settings.address}
            onChange={(e) => set({ address: e.target.value })} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-hours">Opening hours</label>
          <input id="set-hours" className={styles.input} value={settings.openingHours}
            onChange={(e) => set({ openingHours: e.target.value })} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-brand">Brand colour</label>
          <input id="set-brand" className={styles.input} type="color" value={settings.brandColor}
            onChange={(e) => set({ brandColor: e.target.value })} />
          <p className={styles.hint}>Preview only in this slice; full re-skin via config/theme.</p>
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-capacity">Bookings per time slot</label>
          <input id="set-capacity" className={styles.input} type="number" min="1" max="50"
            value={settings.booking.capacityPerSlot}
            onChange={(e) => set({ booking: { ...settings.booking, capacityPerSlot: Number(e.target.value) } })} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-slots">Time slots (comma separated)</label>
          <input id="set-slots" className={styles.input} value={settings.booking.timeSlots.join(', ')}
            onChange={(e) => set({
              booking: {
                ...settings.booking,
                timeSlots: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
              },
            })} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-tax-label">Tax label</label>
          <input id="set-tax-label" className={styles.input} value={settings.tax.label}
            onChange={(e) => set({ tax: { ...settings.tax, label: e.target.value } })} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="set-tax-rate">Tax rate %</label>
          <input id="set-tax-rate" className={styles.input} type="number" min="0" max="100" step="0.1"
            value={settings.tax.ratePercent}
            onChange={(e) => set({ tax: { ...settings.tax, ratePercent: Number(e.target.value) } })} />
          <p className={styles.hint}>Demo default 0% — set only with accountant-confirmed registration.</p>
        </div>

        <div className={`${styles.fullWidth}`}>
          <h2>Services</h2>
          <table className={styles.invoiceTable}>
            <thead><tr><th scope="col">Service</th><th scope="col">Guide price (LKR)</th><th scope="col">Bookable online</th></tr></thead>
            <tbody>
              {settings.services.map((service, index) => (
                <tr key={service.id}>
                  <td>{service.name}<br /><span className={styles.hint}>{formatPrice(service.priceLkr)}</span></td>
                  <td>
                    <input
                      className={styles.input} type="number" min="0" step="1"
                      aria-label={`${service.name} guide price`}
                      value={service.priceLkr}
                      onChange={(e) => {
                        const services = [...settings.services];
                        services[index] = { ...service, priceLkr: Number(e.target.value) };
                        set({ services });
                      }}
                    />
                  </td>
                  <td>
                    <input
                      type="checkbox" checked={service.bookableOnline}
                      aria-label={`${service.name} bookable online`}
                      onChange={(e) => {
                        const services = [...settings.services];
                        services[index] = { ...service, bookableOnline: e.target.checked };
                        set({ services });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={`${styles.actions} ${styles.fullWidth}`}>
          <button type="submit" className={styles.primary}>Save settings (demo)</button>
          <button type="button" className={styles.secondary}
            onClick={() => { const d = defaultSettings(); setSettings(d); saveSettings(d); setMessage('Reset to the demo preset.'); }}>
            Reset to demo preset
          </button>
        </div>
      </form>

      <section aria-label="Export and import settings">
        <h2>Export / import JSON</h2>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="settings-export">Current settings JSON</label>
          <textarea id="settings-export" className={styles.textarea} readOnly rows={10} value={exportJson} />
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary}
            onClick={() => {
              const blob = new Blob([exportJson], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url; a.download = 'garage-settings.json'; a.click();
              URL.revokeObjectURL(url);
            }}>
            Download garage-settings.json
          </button>
        </div>
        <div className={styles.field} style={{ marginTop: '1.5rem' }}>
          <label className={styles.label} htmlFor="settings-import">Import settings JSON</label>
          <textarea id="settings-import" className={styles.textarea} rows={6} value={importText}
            onChange={(e) => setImportText(e.target.value)} placeholder="Paste exported settings JSON…" />
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={onImport}>Import settings</button>
        </div>
      </section>
    </>
  );
}
