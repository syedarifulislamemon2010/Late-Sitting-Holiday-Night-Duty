import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'JB Automation Portal — Janata Bank PLC',
    short_name: 'JB Automation Portal',
    description: 'Janata Bank PLC Automation Portal — Duty Orders, Bills, Leaves, Lunch & Closing Bills, TAZ Committee & Hardware Requisition',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0b5e9e',
    orientation: 'portrait',
    icons: [
      {
        src: '/janata-bank-logo-automation.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
      },
    ],
  };
}
