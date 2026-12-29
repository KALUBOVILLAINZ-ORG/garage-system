import type { Metadata } from 'next';
import { garage } from '@/config/garage';
import styles from '../app.module.css';

export const metadata: Metadata = {
  title: `Credits · ${garage.name}`,
  description: 'Credits and licenses for third-party work used on this site.',
};

/**
 * Credits for original creators of third-party work used on this
 * site. Add a section here whenever a new asset, font, icon set or
 * image is adopted, with its license and source link.
 */
export default function CreditsPage() {
  return (
    <main id="main-content" className={styles.page}>
      <p className={styles.eyebrow}>{garage.name} · Credits</p>
      <h1 className={styles.title}>Credits</h1>
      <p className={styles.lede}>
        This site uses work created by others. The original creators are
        credited below, with the license each work is used under.
      </p>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>3D model</h2>
        <ul className={styles.invoiceNotes}>
          <li>
            <strong>“Original Design Concept Car (2006)”</strong> by{' '}
            <strong>Negitropic</strong>, via Sketchfab — used as the animated
            car in this site&apos;s background, optimized and recolored for
            the site. Model:{' '}
            <a
              href="https://sketchfab.com/3d-models/original-design-concept-car-2006-5b182b6c298f4431b0f13175f021679b"
              target="_blank"
              rel="noopener noreferrer"
            >
              sketchfab.com/3d-models/original-design-concept-car-2006
            </a>
          </li>
          <li>
            License: Sketchfab <strong>Free Standard</strong> license —{' '}
            <a
              href="https://sketchfab.com/licenses"
              target="_blank"
              rel="noopener noreferrer"
            >
              sketchfab.com/licenses
            </a>
            . The model remains the work of its creator; we do not claim
            authorship of it.
          </li>
          <li>
            Terms: the 3D assets on this site are provided for viewing on
            this site only. Extracting, downloading, republishing or
            reusing them — in whole or in part — is prohibited.
          </li>
        </ul>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Fonts</h2>
        <ul className={styles.invoiceNotes}>
          <li>
            <strong>Geist</strong> and <strong>Geist Mono</strong> by Vercel,
            under the SIL Open Font License 1.1, self-hosted at build time.
          </li>
        </ul>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Software</h2>
        <ul className={styles.invoiceNotes}>
          <li>
            <strong>Three.js</strong> (MIT License) renders the 3D background.
          </li>
          <li>
            <strong>Astryx</strong> design system by Meta (MIT License)
            provides interface components and theme.
          </li>
          <li>
            Built with <strong>Next.js</strong> and <strong>React</strong>{' '}
            (MIT License).
          </li>
        </ul>
      </section>

      <section className={styles.panel}>
        <h2 className={styles.sectionTitle}>Icons and images</h2>
        <p className={styles.hint}>
          No third-party icon sets or stock images are currently used;
          interface marks and background artwork are original to this site.
          Any future additions will be credited here.
        </p>
      </section>
    </main>
  );
}
