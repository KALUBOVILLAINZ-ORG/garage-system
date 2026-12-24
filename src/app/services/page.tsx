import type { Metadata } from 'next';
import { garage } from '@/config/garage';
import { ServicesClient } from './services-client';

export const metadata: Metadata = {
  title: `Services · ${garage.name}`,
  description: `Services, guide prices and durations at ${garage.name}.`,
};

export default function ServicesPage() {
  return <ServicesClient />;
}
