export type GarageService = {
  id: string;
  name: string;
  description: string;
  priceLkr: number;
  durationMinutes: number;
  bookableOnline: boolean;
};

export type GarageConfig = {
  name: string;
  tagline: string;
  phone: string;
  address: string;
  currency: string;
  brandColor: string;
  openingHours: string;
  services: GarageService[];
};

export const garage = {
  name: 'Apex Auto Care',
  tagline: 'Precision care for every drive.',
  phone: '+94 77 123 4567',
  address: 'Colombo, Sri Lanka',
  currency: 'LKR',
  brandColor: '#e10600',
  openingHours: 'Mon–Sat, 8:00 AM – 6:00 PM',
  services: [
    {
      id: 'full-service',
      name: 'Full Service',
      description: 'Oil, filters, brakes and a full safety inspection.',
      priceLkr: 18500,
      durationMinutes: 180,
      bookableOnline: true,
    },
    {
      id: 'vehicle-repair',
      name: 'Vehicle Repair',
      description: 'Diagnostics and mechanical repairs by certified technicians.',
      priceLkr: 12000,
      durationMinutes: 240,
      bookableOnline: true,
    },
    {
      id: 'body-wash',
      name: 'Body Wash & Detailing',
      description: 'Exterior wash, interior clean and polish.',
      priceLkr: 4500,
      durationMinutes: 90,
      bookableOnline: true,
    },
    {
      id: 'paint-services',
      name: 'Paint Services',
      description: 'Panel paint, touch-ups and full resprays.',
      priceLkr: 85000,
      durationMinutes: 2880,
      bookableOnline: false,
    },
    {
      id: 'tow-services',
      name: 'Tow Services',
      description: '24/7 breakdown towing within the city.',
      priceLkr: 9500,
      durationMinutes: 60,
      bookableOnline: true,
    },
  ],
} satisfies GarageConfig;