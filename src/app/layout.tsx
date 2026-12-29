import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from './providers';
import { AppNav } from '@/components/app-nav';
import { CarBackground3D } from '@/components/car-background-3d';
import { BrandLoader } from '@/components/brand-loader';
import { SmokeTrailLazy } from '@/components/smoke-trail-lazy';
import { ServiceWorker } from '@/components/service-worker';
import { garage } from '@/config/garage';
import Link from "next/link";

// Free Google Fonts, downloaded at build time and self-hosted by Next.js:
// visitors' browsers never contact Google and no login is involved.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: `${garage.name} — ${garage.tagline}`,
    template: `%s`,
  },
  description: `${garage.tagline} Book a service online and track your vehicle through the workshop.`,
  applicationName: garage.name,
};

export const viewport: Viewport = {
  themeColor: garage.brandColor,
  colorScheme: 'dark',
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <Providers>
          <ServiceWorker />
          <CarBackground3D />
          <BrandLoader />
          <SmokeTrailLazy />
          <AppNav />
          {children}
          <footer style={{ padding: '24px', textAlign: 'center', fontSize: '0.85rem' }}>
            <span>{garage.companyName} · {garage.name}</span>{' · '}<Link href="/privacy">Privacy notice</Link>
            {' · '}
            <Link href="/portal">Customer Portal</Link>
            {' · '}
            <Link href="/support">Support</Link>
            {' · '}
            <Link href="/credits">Credits</Link>
            <div style={{ marginTop: '8px', fontSize: '0.75rem', opacity: 0.75 }}>
              3D car model “Original Design Concept Car (2006)” by Negitropic via
              Sketchfab. Site 3D assets are provided for viewing on this site only —
              extracting, republishing or reusing them is prohibited.
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}