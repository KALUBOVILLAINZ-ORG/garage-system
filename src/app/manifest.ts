import type { MetadataRoute } from 'next';
import { garage } from '@/config/garage';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: garage.name,
    short_name: garage.name,
    description: garage.tagline,
    start_url: '/',
    display: 'standalone',
    scope: '/',
    categories: ['business', 'productivity'],
    background_color: '#0a0a0a',
    theme_color: garage.brandColor,
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}