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
  /** True while this preset is fictional demo content, not a real garage. */
  isDemo: boolean;
  tax: { label: string; ratePercent: number };
  booking: {
    timeSlots: string[];
    capacityPerSlot: number;
    /** JS weekday numbers (0 = Sunday) the garage is closed. */
    closedWeekdays: number[];
  };
  services: GarageService[];
  support: {
    email: string;
    phone: string;
    whatsapp: string;
    hours: string;
  };
  privacy: {
    /** Data controller identity shown in the privacy notice. */
    controllerName: string;
    controllerAddress: string;
    /** Data Protection Officer / privacy contact (configure before launch). */
    dpoName: string;
    dpoEmail: string;
    dpoPhone: string;
  };
};

export const garage = {
  name: 'Kalubovillainz',
  tagline: 'Garage care, handled with precision.',
  phone: '+94 77 123 4567',
  address: 'Colombo, Sri Lanka',
  currency: 'LKR',
  brandColor: '#b44a3c',
  openingHours: 'Mon–Sat, 8:00 AM – 6:00 PM',
  isDemo: true,
  // Demo default: no tax invented. A real garage sets its registered
  // label/rate here (e.g. VAT) after accountant confirmation.
  tax: { label: 'Tax', ratePercent: 0 },
  booking: {
    timeSlots: ['8:00 AM', '10:00 AM', '1:00 PM', '3:00 PM'],
    capacityPerSlot: 2,
    closedWeekdays: [0],
  },
  support: {
    // Demo placeholders — configure real support channels before launch.
    email: 'support@example.invalid',
    phone: '+94 77 123 4567',
    whatsapp: '+94 77 123 4567',
    hours: 'Mon–Sat, 8:00 AM – 6:00 PM',
  },
  privacy: {
    controllerName: 'Kalubovillainz (demo — replace with the legal entity name)',
    controllerAddress: 'Colombo, Sri Lanka',
    dpoName: 'Privacy contact (configure DPO_NAME before launch)',
    dpoEmail: 'privacy@example.invalid',
    dpoPhone: '+94 77 123 4567',
  },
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
      description: 'Diagnostics and mechanical repairs, quoted before work begins.',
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
      description: 'Breakdown towing within the city — call to confirm availability.',
      priceLkr: 9500,
      durationMinutes: 60,
      bookableOnline: true,
    },
  ],
} satisfies GarageConfig;